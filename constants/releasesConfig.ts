/**
 * QuatriviumReleases: registro inmutable de versiones publicadas del APK.
 * La app solo lee la huella del certificado de firma (signingCertificate).
 */
export const RELEASES_ABI = [
  'function founder() view returns (address)',
  'function signingCertificate() view returns (bytes32)',
  'function publish(uint256 versionCode, bytes32 hash, bytes32 certificate)',
  'function total() view returns (uint256)',
  'function version(uint256 i) view returns (uint256 versionCode, bytes32 hash, uint256 publishedAt, bytes32 certificate)',
];
