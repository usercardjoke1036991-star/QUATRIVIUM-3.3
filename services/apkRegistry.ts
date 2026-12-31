import { AbiCoder, Interface } from 'ethers';
import { RELEASES_ABI } from '../constants/releasesConfig';

const RELEASES = new Interface(RELEASES_ABI);

/** Lee signingCertificate() de QuatriviumReleases. La vista registra la huella del certificado de firma. */
const SELECTOR = RELEASES.getFunction('signingCertificate')!.selector;

export async function readPublishedCert(
  provider: { call: (tx: { to: string; data: string }) => Promise<string> },
  address: string
): Promise<string> {
  if (!address) return '';
  const raw = await provider.call({ to: address, data: SELECTOR });
  if (!raw || raw === '0x' || raw.length < 66) return '';
  const [cert] = AbiCoder.defaultAbiCoder().decode(['bytes32'], raw);
  return String(cert);
}
