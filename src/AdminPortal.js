// src/AdminPortal.js - Updated to call the API
import { useState } from 'react';
import { BrowserProvider, Contract, parseUnits } from 'ethers'; 
import FundTrackerABI from './abi.json';
import MockUSDC_ABI from './MockUSDC_abi.json'; 

// --- SET YOUR ADDRESSES ---
const adminAddress = "0x269104846C7576e40198269477b2B4A632A1fea5";
const contractAddress = "0x0F521b6f91a52D0376f83F51075eE9816085C942";
const usdcContractAddress = "0xD886716DD02700796D06158220fAF5070400C0C1"; 

function AdminPortal({ walletAddress }) {
  // --- States for ALL forms ---
  const [propId, setPropId] = useState("");
  const [propName, setPropName] = useState("");
  const [propBudget, setPropBudget] = useState("");
  const [propLat, setPropLat] = useState("28.6129"); // Hard-code project geofence
  const [propLon, setPropLon] = useState("77.2295"); //
  
  const [reportProjId, setReportProjId] = useState("");
  const [reportName, setReportName] = useState("");
  const [reportCid, setReportCid] = useState("");
  
  const [bidProjId, setBidProjId] = useState("");
  const [bidDuration, setBidDuration] = useState("600");
  
  const [closeBidProjId, setCloseBidProjId] = useState("");
  const [winProjId, setWinProjId] = useState("");
  
  // --- Log Expenditure States ---
  const [logExpId, setLogExpId] = useState("");
  const [logProjId, setLogProjId] = useState("");
  const [logCategory, setLogCategory] = useState("Concrete"); // Default for AI test
  const [logAmount, setLogAmount] = useState("");
  const [logQuantity, setLogQuantity] = useState("1"); // For Price Anomaly
  const [logSupplierWallet, setLogSupplierWallet] = useState(""); // For Watchlist
  const [logLat, setLogLat] = useState(""); 
  const [logLon, setLogLon] = useState(""); 
  
  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("1000000"); 

  const [message, setMessage] = useState(""); 

  // --- Helper: Get Ethers Signer & Contract (For client-side calls) ---
  const getContract = async (cAddress, cAbi) => {
    if (!window.ethereum) { alert("MetaMask is not installed."); return null; }
    const provider = new BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    return new Contract(cAddress, cAbi, signer);
  };
  
  // --- Helper: Execute Transaction (For client-side calls) ---
  const executeTransaction = async (contract, functionName, args) => {
    setMessage(`Submitting ${functionName} transaction...`);
    try {
      const tx = await contract[functionName](...args);
      await tx.wait();
      setMessage(`Success! Transaction mined: ${tx.hash}`);
      return true;
    } catch (error) {
      console.error(`Error in ${functionName}:`, error);
      setMessage(`Error: ${error.message}`);
      return false;
    }
  };

  // --- Admin Form Handlers (Client-side) ---
  const handlePropose = async (e) => {
    e.preventDefault();
    const contract = await getContract(contractAddress, FundTrackerABI);
    if (contract) executeTransaction(contract, 'proposeProject', [propId, propName, propBudget]);
  };
  const handleAddReport = async (e) => { e.preventDefault(); const contract = await getContract(contractAddress, FundTrackerABI); if (contract) executeTransaction(contract, 'addReport', [reportProjId, reportName, reportCid]); };
  const handleOpenBidding = async (e) => { e.preventDefault(); const contract = await getContract(contractAddress, FundTrackerABI); if (contract) executeTransaction(contract, 'openBidding', [bidProjId, bidDuration]); };
  const handleCloseBidding = async (e) => { e.preventDefault(); const contract = await getContract(contractAddress, FundTrackerABI); if (contract) executeTransaction(contract, 'closeBidding', [closeBidProjId]); };
  const handleSelectWinner = async (e) => { e.preventDefault(); const contract = await getContract(contractAddress, FundTrackerABI); if (contract) executeTransaction(contract, 'selectWinner', [winProjId, "0x0000000000000000000000000000000000000000", true]); };
  const handleTransferUsdc = async (e) => { e.preventDefault(); const contract = await getContract(usdcContractAddress, MockUSDC_ABI); if (!contract) return; const amountWithDecimals = parseUnits(transferAmount, 6); executeTransaction(contract, 'transfer', [transferTo, amountWithDecimals]); };

  
  // --- NEW! LOG EXPENDITURE HANDLER (Calls API) ---
  const handleLogExpenditure = async (e) => {
    e.preventDefault();
    setMessage("Submitting to AI Auditor...");

    // 1. Create the JSON receipt from our form
    const receiptJSON = {
      category: logCategory,
      quantity: Number(logQuantity),
      supplier_wallet_address: logSupplierWallet
      // Add more fields here
    };

    // 2. Send all data to our API endpoint
    try {
      const response = await fetch('/api/logExpenditure', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: logProjId,
          expenditureID: logExpId,
          category: logCategory,
          amount: logAmount,
          receiptJSON: receiptJSON, // Send the full object
          supplierLat: Number(logLat),
          supplierLon: Number(logLon),
          approvedLat: Number(propLat), // Send the project's geofence
          approvedLon: Number(propLon)
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage(`Success! Audits Passed. Tx: ${result.txHash}`);
        // Clear form
        setLogExpId("");
        setLogCategory("Concrete");
        setLogAmount("");
        setLogQuantity("1");
        setLogSupplierWallet("");
        setLogLat("");
        setLogLon("");
      } else {
        // Show the audit failure message
        setMessage(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error(error);
      setMessage("Error: Failed to connect to AI Auditor.");
    }
  };

  // --- Render ---
  return (
    <>
      <h2 style={{ color: '#007BFF', marginTop: 0 }}>👩‍💼 Super-Admin Portal</h2>
      {message && <p style={{ backgroundColor: '#eee', padding: '10px', borderRadius: '4px', wordBreak: 'break-word' }}>{message}</p>}

      {/* --- Form 1: Propose Project (Set Geofence) --- */}
      <form onSubmit={handlePropose} className="AdminForm">
        <h3>Phase 1: Propose Project (Set Geofence)</h3>
        <input className="form-input" value={propId} onChange={(e) => setPropId(e.target.value)} placeholder="Project ID (BRIDGE-001)" required />
        <input className="form-input" value={propName} onChange={(e) => setPropName(e.target.value)} placeholder="Project Name" required />
        <input className="form-input" type="number" value={propBudget} onChange={(e) => setPropBudget(e.target.value)} placeholder="Estimated Budget ($)" required />
        <br />
        <input className="form-input" value={propLat} onChange={(e) => setPropLat(e.target.value)} placeholder="Project Latitude" required />
        <input className="form-input" value={propLon} onChange={(e) => setPropLon(e.target.value)} placeholder="Project Longitude" required />
        <button type="submit" className="form-button">Propose</button>
      </form>

      {/* --- Other Forms (Unchanged) --- */}
      <form onSubmit={handleAddReport} className="AdminForm"><h3>Phase 1: Add Report</h3>
        <input className="form-input" value={reportProjId} onChange={(e) => setReportProjId(e.target.value)} placeholder="Project ID" required />
        <input className="form-input" value={reportName} onChange={(e) => setReportName(e.target.value)} placeholder="Report Name (e.g., Cost Analysis)" required />
        <input className="form-input" value={reportCid} onChange={(e) => setReportCid(e.target.value)} placeholder="Report CID (Qm...)" required />
        <button type="submit" className="form-button">Add Report</button>
      </form>
      <form onSubmit={handleOpenBidding} className="AdminForm"><h3>Phase 2: Open Bidding</h3>
        <input className="form-input" value={bidProjId} onChange={(e) => setBidProjId(e.target.value)} placeholder="Project ID" required />
        <input className="form-input" type="number" value={bidDuration} onChange={(e) => setBidDuration(e.target.value)} placeholder="Duration (seconds)" required />
        <button type="submit" className="form-button">Open Bidding</button>
      </form>
      <form onSubmit={handleCloseBidding} className="AdminForm"><h3>Phase 2: Close Bidding</h3>
        <input className="form-input" value={closeBidProjId} onChange={(e) => setCloseBidProjId(e.target.value)} placeholder="Project ID" required />
        <button type="submit" className="form-button">Close Bidding</button>
      </form>
      <form onSubmit={handleSelectWinner} className="AdminForm"><h3>Phase 2: Select Winner</h3>
        <input className="form-input" value={winProjId} onChange={(e) => setWinProjId(e.target.value)} placeholder="Project ID" required />
        <button type="submit" className="form-button">Auto-Select Lowest Bidder</button>
      </form>

      {/* --- Form 6: Log Expenditure (NOW CALLS API) --- */}
      <form onSubmit={handleLogExpenditure} className="AdminForm">
        <h3>Phase 3: Log Expenditure (AI Audit)</h3>
        <p style={{fontSize: '0.9em', color: '#555'}}>This form calls the AI Auditor. Geofence is hard-coded to project: {propLat}, {propLon}</p>
        
        <input className="form-input" value={logProjId} onChange={(e) => setLogProjId(e.target.value)} placeholder="Project ID (e.g., BRIDGE-001)" required />
        <input className="form-input" value={logExpId} onChange={(e) => setLogExpId(e.target.value)} placeholder="Expenditure ID (E-001)" required />
        <br/>
        <input className="form-input" value={logCategory} onChange={(e) => setLogCategory(e.target.value)} placeholder="Category (e.g., Concrete)" required />
        <input className="form-input" type="number" value={logAmount} onChange={(e) => setLogAmount(e.target.value)} placeholder="Amount ($)" required />
        <input className="form-input" type="number" value={logQuantity} onChange={(e) => setLogQuantity(e.target.value)} placeholder="Quantity (e.g., 1)" required />
        <br/>
        <input className="form-input" value={logSupplierWallet} onChange={(e) => setLogSupplierWallet(e.target.value)} placeholder="Supplier Wallet Address" required />
        <br/>
        <input className="form-input" value={logLat} onChange={(e) => setLogLat(e.target.value)} placeholder="Supplier Latitude (e.g., 28.6130)" required />
        <input className="form-input" value={logLon} onChange={(e) => setLogLon(e.target.value)} placeholder="Supplier Longitude (e.g., 77.2296)" required />
        
        <button type="submit" className="form-button">Run Audits & Log Payment</button>
      </form>
      
      {/* --- mUSDC Faucet Form --- */}
      <form onSubmit={handleTransferUsdc} className="AdminForm faucet-form"><h3>Admin Tool: Fund Wallet</h3>
        <input 
          className="form-input"
          value={transferTo} 
          onChange={(e) => setTransferTo(e.target.value)} 
          placeholder="Recipient Address" 
          required 
          style={{ width: '300px' }} 
        />
        <input 
          className="form-input"
          type="number" 
          value={transferAmount} 
          onChange={(e) => setTransferAmount(e.target.value)} 
          placeholder="Amount (whole $)" 
          required 
        />
        <button type="submit" className="form-button faucet-button">Transfer mUSDC</button>
      </form>
    </>
  );
}

export default AdminPortal;