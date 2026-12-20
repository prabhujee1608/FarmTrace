// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title FarmTrace (Hackathon Prototype Contract)
 * @notice Minimal on-chain anchor for agricultural produce batch IDs and event hashes.
 * @dev SECURITY NOTE: As outlined in the FarmTrace Solution Blueprint, this contract
 *      is a conceptual/testnet anchor. Personal contact data, certificates, photos,
 *      and private contracts stay OFF-CHAIN. Only compact SHA-256 record hashes and
 *      event references are anchored on-chain.
 */
contract FarmTrace {
    struct Batch {
        address creator;
        uint256 createdAt;
        bool exists;
    }

    struct AnchoredEvent {
        bytes32 recordHash;
        string eventType;
        address actor;
        uint256 timestamp;
    }

    address public admin;
    mapping(address => bool) public verifiedParticipants;
    mapping(bytes32 => Batch) public batches;
    mapping(bytes32 => AnchoredEvent[]) private batchEvents;

    event ParticipantVerified(address indexed participant, bool status);
    event BatchCreated(bytes32 indexed batchId, address indexed creator, uint256 timestamp);
    event EventRecorded(
        bytes32 indexed batchId,
        bytes32 indexed recordHash,
        string eventType,
        address indexed actor,
        uint256 timestamp
    );

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier onlyVerified() {
        require(verifiedParticipants[msg.sender] || msg.sender == admin, "Unverified participant");
        _;
    }

    constructor() {
        admin = msg.sender;
        verifiedParticipants[msg.sender] = true;
    }

    function setParticipantVerification(address participant, bool status) external onlyAdmin {
        verifiedParticipants[participant] = status;
        emit ParticipantVerified(participant, status);
    }

    function createBatch(bytes32 batchId) external onlyVerified {
        require(!batches[batchId].exists, "Batch already exists");
        batches[batchId] = Batch({
            creator: msg.sender,
            createdAt: block.timestamp,
            exists: true
        });
        emit BatchCreated(batchId, msg.sender, block.timestamp);
    }

    function recordEvent(
        bytes32 batchId,
        bytes32 recordHash,
        string calldata eventType
    ) external onlyVerified {
        require(batches[batchId].exists, "Unknown batch");
        batchEvents[batchId].push(
            AnchoredEvent({
                recordHash: recordHash,
                eventType: eventType,
                actor: msg.sender,
                timestamp: block.timestamp
            })
        );
        emit EventRecorded(batchId, recordHash, eventType, msg.sender, block.timestamp);
    }

    function getEventCount(bytes32 batchId) external view returns (uint256) {
        return batchEvents[batchId].length;
    }

    function getEvent(bytes32 batchId, uint256 index) external view returns (AnchoredEvent memory) {
        return batchEvents[batchId][index];
    }
}
