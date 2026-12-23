import { isAddress } from 'ethers';
import { ZERO_ADDRESS } from './arbitrum';
import { DEPLOYED_MAINNET } from './deployedAddresses';

export const ALTA_ABI = [
  'function pagarRegistro(address invitador)',
  'function registroHecho(address) view returns (bool)',
  'function credit() view returns (address)',
  'function reserva() view returns (address)',
  'event RegistroPagado(address indexed usuario)',
  'event InvitadorPagado(address indexed invitador, address indexed usuario, uint256 monto, address indexed token)',
  'event BienvenidaPagada(address indexed usuario, uint256 monto, address indexed token)',
];

/** Registro Real de una vez: 15 LUSD. */
export const CREDIT_ALTA_LUSD = 15;
/** Reparto con código: 10 invitador + 2 fondo + 1 fundador + 1 bienvenida + 1 Reserva. */
export const CREDIT_ALTA_INVITADOR_LUSD = 10;
export const CREDIT_ALTA_FUNDADOR_LUSD = 1;
export const CREDIT_ALTA_BIENVENIDA_LUSD = 1;
export const CREDIT_ALTA_FONDO_LUSD = 2;
export const CREDIT_ALTA_RESERVA_LUSD = 1;
/** Reparto orgánico: 12 fundador + 2 fondo + 1 Reserva. */
export const CREDIT_ALTA_ORGANICO_FUNDADOR_LUSD = 12;
/** 1 LUSD del sello de primera que Credit reserva para el primer L1. */
export const CREDIT_SELLO_LUSD = 1;

function envAddr(name: string): string {
  return String(process.env[name] || '').trim();
}

export function getAltaAddress(): string {
  return envAddr('EXPO_PUBLIC_ALTA_ADDRESS_MAINNET') || DEPLOYED_MAINNET.alta || '';
}

export function isAltaConfigured(): boolean {
  const address = getAltaAddress();
  return (
    Boolean(address) && isAddress(address) && address.toLowerCase() !== ZERO_ADDRESS.toLowerCase()
  );
}
