import { FallbackProvider, JsonRpcProvider, isAddress, type AbstractProvider } from 'ethers';
import { isHttpsUrl } from '../utils/sanitize';
import { ARBITRUM_MAINNET, ZERO_ADDRESS } from './arbitrum';
import { DEPLOYED_MAINNET } from './deployedAddresses';

const envRaw = (process.env.EXPO_PUBLIC_APP_ENV || '').trim().toLowerCase();

export function isStoreProduction(): boolean {
  return envRaw === 'production';
}

export const APP_ENV = envRaw === 'development' ? 'development' : 'production';

/** La app opera únicamente en Arbitrum One. El crédito está listo cuando el contrato mainnet existe. */
export function isCreditReady(): boolean {
  return isContractConfigured();
}

/** Donar se ve en Cuenta Real. */
export function isDonationVisible(): boolean {
  return true;
}

/** Enviar donación: solo con contrato mainnet. El destino es la billetera personal del fundador. */
export function isDonationEnabled(): boolean {
  return isContractConfigured();
}

/** El acceso viejo (2 LUSD) usa mainnet. Con Alta, el cobro lo decide isAltaConfigured. */
export function isAccessPaymentEnabled(): boolean {
  return isContractConfigured();
}

let cachedProvider: AbstractProvider | null = null;
let lastRpcCheck = 0;

export const NETWORK_CONFIG = {
  chainId: ARBITRUM_MAINNET.chainId,
  chainName: ARBITRUM_MAINNET.chainName,
};

function usableRpc(url: string | undefined): url is string {
  if (!url || !/^https:\/\//i.test(url)) return false;
  if (/rpc\.ankr\.com/i.test(url) && !/rpc\.ankr\.com\/[^/]+\/[A-Za-z0-9]/i.test(url)) return false;
  return true;
}

const LIVE_RPCS = [
  process.env.EXPO_PUBLIC_ARBITRUM_MAINNET_RPC_PRIMARY,
  ...ARBITRUM_MAINNET.rpc,
].filter(usableRpc);

export const RPC_URLS = {
  get primary() {
    return LIVE_RPCS[0];
  },
  get fallback1() {
    return LIVE_RPCS[1] || LIVE_RPCS[0];
  },
  get fallback2() {
    return LIVE_RPCS[2] || LIVE_RPCS[1] || LIVE_RPCS[0];
  },
};

export const CONTRACT_ADDRESSES = {
  mainnet:
    process.env.EXPO_PUBLIC_CONTRACT_ADDRESS_MAINNET || DEPLOYED_MAINNET.contract || ZERO_ADDRESS,
};

/** Dos URL del mismo host son un solo RPC. Una clave en la URL no entra. */
export function dedupeRpcHosts(urls: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const url of urls) {
    if (!url.startsWith('https://') || /[?&](?:apikey|key)=/i.test(url)) continue;
    let host = '';
    try {
      host = new URL(url).hostname.toLowerCase();
    } catch {
      continue;
    }
    if (!host || seen.has(host)) continue;
    seen.add(host);
    out.push(url);
  }
  return out;
}

/** Los RPC públicos de Arbitrum One. Sin clave de proveedor. */
export function publicRpcList(): string[] {
  return dedupeRpcHosts(ARBITRUM_MAINNET.rpc);
}

function uniqueHttpsRpcs(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const url of [RPC_URLS.primary, RPC_URLS.fallback1, RPC_URLS.fallback2, ...LIVE_RPCS]) {
    if (!url) continue;
    const key = url.replace(/\/$/, '');
    if (!isHttpsUrl(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

const RPC_CHECK_MS = 60_000;

async function quorumChainId(urls: string[], expected: number): Promise<void> {
  const votes = await Promise.all(
    urls.map(async (url) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        try {
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }),
            signal: controller.signal,
          });
          const body = (await response.json()) as { result?: string };
          return Number.parseInt(body.result || '0', 16);
        } finally {
          clearTimeout(timer);
        }
      } catch {
        return -1;
      }
    })
  );
  const matched = votes.filter((chainId) => chainId === expected).length;
  const needed = urls.length >= 2 ? 2 : 1;
  if (matched < needed) {
    throw new Error('RPC chain mismatch: el quorum de nodos no coincide con la red configurada.');
  }
}

export const getProviderWithFallback = (): AbstractProvider => {
  if (cachedProvider) {
    return cachedProvider;
  }

  const urls = uniqueHttpsRpcs();
  if (urls.length === 0) {
    throw new Error('No RPC URL configured');
  }

  const network = { chainId: NETWORK_CONFIG.chainId, name: NETWORK_CONFIG.chainName };
  const configs = urls.map((url, index) => ({
    provider: new JsonRpcProvider(url, network, { staticNetwork: true, batchMaxCount: 1 }),
    priority: index + 1,
    weight: 1,
    stallTimeout: 2000,
  }));

  // quorum 1: un RPC basta para lecturas. El chainId ya se valida en quorumChainId().
  // Un countdown (p. ej. cooldown) nunca coincide entre 3 nodos si el default es ceil(n/2).
  cachedProvider =
    configs.length === 1
      ? configs[0].provider
      : new FallbackProvider(configs, NETWORK_CONFIG.chainId, { quorum: 1 });
  return cachedProvider;
};

function withRpcTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export async function assertTrustedRpc(provider?: AbstractProvider): Promise<AbstractProvider> {
  const resolved = provider || getProviderWithFallback();
  const now = Date.now();
  if (now - lastRpcCheck < RPC_CHECK_MS) return resolved;

  await quorumChainId(uniqueHttpsRpcs(), NETWORK_CONFIG.chainId);
  const network = await withRpcTimeout(resolved.getNetwork(), 8_000);
  if (Number(network.chainId) !== NETWORK_CONFIG.chainId) {
    cachedProvider = null;
    lastRpcCheck = 0;
    throw new Error('RPC chain mismatch');
  }

  const address = getContractAddress();
  if (isContractConfigured() && isAddress(address)) {
    const code = await withRpcTimeout(resolved.getCode(address), 8_000);
    if (!code || code === '0x') {
      cachedProvider = null;
      lastRpcCheck = 0;
      throw new Error('El RPC no ve el contrato de Quatrivium Finance en esta red.');
    }
  }

  lastRpcCheck = now;
  return resolved;
}

export const getContractAddress = (_network: 'mainnet' = 'mainnet'): string => {
  return CONTRACT_ADDRESSES.mainnet;
};

export const isContractConfigured = (_network: 'mainnet' = 'mainnet'): boolean => {
  const address = getContractAddress();
  if (!address || address.toLowerCase() === ZERO_ADDRESS || !isAddress(address)) {
    return false;
  }
  // Real no está listo hasta el deploy oficial. Una dirección suelta en .env
  // no debe mandar transacciones a mainnet (revert vacío / require(false)).
  const official = String(DEPLOYED_MAINNET.contract || '').toLowerCase();
  if (!official || official === ZERO_ADDRESS.toLowerCase()) return false;
  return address.toLowerCase() === official;
};
