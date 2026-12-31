// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title QuatriviumReleases
/// @notice Release registry. Only the founder wallet may publish. Entries are append-only.
///         The signing certificate fingerprint is identical for every release.
///         Kept separate from Credit to preserve the EIP-170 margin.
contract QuatriviumReleases {
    address public immutable founder;

    struct Version {
        uint256 versionCode;
        bytes32 hash;
        uint256 publishedAt;
        bytes32 certificate;
    }

    Version[] private _versiones;
    bytes32 public signingCertificate;

    error OnlyFounder();
    error InvalidVersion();
    error CertificateMismatch();

    event ReleasePublished(
        uint256 indexed versionCode,
        bytes32 hash,
        bytes32 certificate,
        uint256 publishedAt
    );

    constructor(address founder_) {
        if (founder_ == address(0)) revert OnlyFounder();
        founder = founder_;
    }

    function publish(uint256 versionCode, bytes32 hash, bytes32 certificate) external {
        if (msg.sender != founder) revert OnlyFounder();
        if (versionCode == 0 || hash == bytes32(0) || certificate == bytes32(0)) revert InvalidVersion();
        if (signingCertificate == bytes32(0)) {
            signingCertificate = certificate;
        } else if (certificate != signingCertificate) {
            revert CertificateMismatch();
        }
        _versiones.push(
            Version({
                versionCode: versionCode,
                hash: hash,
                publishedAt: block.timestamp,
                certificate: certificate
            })
        );
        emit ReleasePublished(versionCode, hash, certificate, block.timestamp);
    }

    function total() external view returns (uint256) {
        return _versiones.length;
    }

    function version(uint256 i)
        external
        view
        returns (uint256 versionCode, bytes32 hash, uint256 publishedAt, bytes32 certificate)
    {
        Version memory v = _versiones[i];
        return (v.versionCode, v.hash, v.publishedAt, v.certificate);
    }
}
