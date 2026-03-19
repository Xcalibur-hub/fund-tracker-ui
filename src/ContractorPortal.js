// src/ContractorPortal.js
import { useState } from 'react';
import { BrowserProvider, Contract, parseUnits } from 'ethers';
import FundTrackerABI from './abi.json';
import MockUSDC_ABI from './MockUSDC_abi.json'; 

// --- SET YOUR CONTRACT ADDRESSES ---
const fundTrackerAddress = "0x0F521b6f91a52D0376f83F51075eE9816085C942";
const usdcContractAddress = "0xD886716DD02700796D06158220fAF5070400C0C1";

// Internal BidForm component
function BidForm({ project, walletAddress }) {
  // ... (State and logic is the same)
  const [bidAmount, setBidAmount] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const [isBidding, setIsBidding] = useState(false);
  const [message, setMessage] = useState("");

  const handleApprove = async (e) => {
    e.preventDefault();
    if (!bidAmount) return setMessage("Please enter a bid amount.");
    setMessage(`Approving ${bidAmount} USDC...`);
    setIsApproving(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const usdcContract = new Contract(usdcContractAddress, MockUSDC_ABI, signer);
      const amountWithDecimals = parseUnits(bidAmount, 6);
      const tx = await usdcContract.approve(fundTrackerAddress, amountWithDecimals);
      await tx.wait(); 
      setMessage("Approval successful! You can now submit your bid.");
      setIsApproved(true);
    } catch (error) {
      console.error("Error approving:", error);
      setMessage(`Approval failed: ${error.message}`);
    }
    setIsApproving(false);
  };

  const handleSubmitBid = async (e) => {
    e.preventDefault();
    setMessage(`Submitting bid of ${bidAmount} USDC...`);
    setIsBidding(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const fundTrackerContract = new Contract(fundTrackerAddress, FundTrackerABI, signer);
      const tx = await fundTrackerContract.submitBid(project.id, bidAmount);
      await tx.wait();
      setMessage("Bid submitted successfully!");
    } catch (error) {
      console.error("Error submitting bid:", error);
      setMessage(`Bid submission failed: ${error.message}`);
    }
    setIsBidding(false);
  };
  // ... (Rest of BidForm render)
  
  if (!walletAddress) {
    return <p>Please connect your wallet to submit a bid.</p>;
  }

  return (
    <form className="ContractorBidCard">
      <div className="FormGroup">
        <label>Your Bid Amount (whole $): </label>
        <input 
          type="number" 
          className="form-input"
          value={bidAmount}
          onChange={(e) => setBidAmount(e.target.value)}
          disabled={isApproved}
        />
      </div>
      {!isApproved ? (
        <button 
          onClick={handleApprove} 
          disabled={isApproving}
          className="form-button bid-button-approve"
        >
          {isApproving ? 'Approving...' : 'Step 1: Approve USDC'}
        </button>
      ) : (
        <button 
          onClick={handleSubmitBid} 
          disabled={isBidding}
          className="form-button bid-button-submit"
        >
          {isBidding ? 'Submitting...' : 'Step 2: Submit Bid'}
        </button>
      )}
      {message && <p style={{ fontSize: '14px', marginTop: '10px' }}>{message}</p>}
    </form>
  );
}

// Main ContractorPortal component
function ContractorPortal({ projects, walletAddress }) {
  const biddingProjects = projects.filter(p => p.status === "Bidding");

  if (biddingProjects.length === 0) {
    return null; // Don't show anything if no projects are bidding
  }

  return (
    <div className="ContractorPortalCard">
      <h2>👷 Contractor Portal: Open for Bidding</h2>
      {biddingProjects.map(project => (
        <div key={project.id}>
          <h3 style={{ marginTop: 0 }}>{project.projectName}</h3>
          <p><strong>ID:</strong> {project.id}</p>
          <p><strong>Status:</strong> {project.status}</p>
          <BidForm project={project} walletAddress={walletAddress} />
        </div>
      ))}
    </div>
  );
}
export default ContractorPortal;