// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Registra solo el hash SHA-256 del evento (sin datos personales).
contract AnclajeTrazabilidadChanchamayo {
    event IntegridadAnclada(
        bytes32 indexed hashContenido,
        string identificadorEslabon,
        uint256 fecha
    );

    function anclarHash(bytes32 hashContenido, string calldata identificadorEslabon) external {
        emit IntegridadAnclada(hashContenido, identificadorEslabon, block.timestamp);
    }
}