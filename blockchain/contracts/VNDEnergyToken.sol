// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title VNDEnergyToken (VNDT)
 * @notice Token thanh toán năng lượng chuẩn ERC-20 neo tỷ giá 1:1 với VNĐ (1 VNDT = 1 VNĐ)
 *         phục vụ thanh toán tự động và ký quỹ (Escrow) trong vi lưới điện P2P.
 */
contract VNDEnergyToken is ERC20, Ownable {
    uint256 public constant MAX_FAUCET_AMOUNT = 20_000_000 * 1e18; // Tối đa 20,000,000 VNDT / lần nhận thử nghiệm

    event FaucetClaimed(address indexed recipient, uint256 amount);

    constructor(uint256 initialSupplyVnd) ERC20("Vietnam SmartGrid Energy Token", "VNDT") Ownable(msg.sender) {
        if (initialSupplyVnd > 0) {
            _mint(msg.sender, initialSupplyVnd * 1e18);
        }
    }

    /**
     * @notice Cấp phát token cho tài khoản tham gia vi lưới điện (do đơn vị vận hành thực hiện)
     */
    function mint(address to, uint256 amountWei) external onlyOwner {
        _mint(to, amountWei);
    }

    /**
     * @notice Faucet phục vụ thử nghiệm thực tế trên Web DApp cho các hộ gia đình/doanh nghiệp
     */
    function claimFaucet(uint256 amountVnd) external {
        uint256 amountWei = amountVnd * 1e18;
        require(amountWei > 0 && amountWei <= MAX_FAUCET_AMOUNT, "Faucet amount out of range");
        _mint(msg.sender, amountWei);
        emit FaucetClaimed(msg.sender, amountWei);
    }
}
