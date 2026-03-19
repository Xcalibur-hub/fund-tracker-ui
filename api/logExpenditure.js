// This is your Vercel Serverless Function (your backend)
// It runs all 5 audits and then calls the smart contract.

import { ethers } from 'ethers';

// --- 1. CONTRACT & WALLET SETUP ---
// Vercel will get these from your "Environment Variables"
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const RPC_URL = process.env.RPC_URL; // Your Infura/Alchemy Sepolia URL
const SERVER_WALLET_KEY = process.env.SERVER_WALLET_KEY; // Your secure server wallet's private key
const ABI = [
  // --- PASTE YOUR FULL, MINIFIED FundTrackerComplete ABI HERE ---
  // Example:
  "constructor(address)", "event BidRefunded(address indexed,uint256)", "event BidSubmitted(string,address indexed,uint256)", "event BiddingClosed(string)", "event ExpenditureLogged(string,string,uint256,string)", "event ProjectCreated(string,string,uint256)", "event ProjectFlagged(string,string)", "event ProjectProposed(string,string,uint256)", "event ProjectReadyForBids(string,uint256)", "event ReportAdded(string,string,string)", "event WinnerSelected(string,address indexed,uint256)", "function addReport(string,string,string)", "function admin() view returns (address)", "function allProjectIDs(uint256) view returns (string)", "function authorizeServer(address)", "function bidders(string,uint256) view returns (address)", "function bids(string,address) view returns (uint256)", "function closeBidding(string)", "function getExpendituresForProject(string) view returns (tuple(string,string,uint256,string,uint256)[] memory)", "function getProjectCount() view returns (uint256)", "function getReportsForProject(string) view returns (tuple(string,string,uint256)[] memory)", "function logExpenditure(string,string,string,uint256,string)", "function openBidding(string,uint256)", "function projectExpenditures(string,uint256) view returns (string,string,uint256,string,uint256)", "function projectReports(string,uint256) view returns (string,string,uint256)", "function projects(string) view returns (string,string,string,address,uint256,uint256,uint256,bool,string,uint256,uint256,address)", "function proposeProject(string,string,uint256)", "function selectWinner(string,address,bool)", "function serverWallet() view returns (address)", "function submitBid(string,uint256)", "function updateProjectStatus(string,string)"
  // --- END OF ABI ---
];

// --- 2. AUDIT HELPER FUNCTIONS ---

// Geofence Check
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

// AI Object Detection (Simulation)
function runAiModel(receipt) {
  // This simulates the Duality AI Challenge
  // In a real app, you'd send an image file to your YOLO model
  if (receipt.category.toLowerCase().includes("concrete") && receipt.quantity > 0) {
    return { object_detected: "cement-truck", count: 1 };
  }
  return { object_detected: "other", count: 0 };
}

// Price Anomaly Check
function runPriceAnomalyCheck(receipt, amount) {
  const priceList = { "Concrete": 150, "Steel": 800, "Labor": 40 };
  const avgPrice = priceList[receipt.category] || 10000; // Default
  const maxAllowedPrice = avgPrice * 1.5; // Allow 50% over avg
  const pricePerUnit = amount / (receipt.quantity || 1);

  if (pricePerUnit > maxAllowedPrice) {
    throw new Error(`Price Anomaly FAILED: Price of $${pricePerUnit}/unit is 50% over the average of $${avgPrice}.`);
  }
}

// Supplier Watchlist Check
function runSupplierWatchlist(receipt) {
  const BLOCKED_SUPPLIERS = [
    "0xDEAD00000000000000000000000000000000BEEF",
    "0x1234567890123456789012345678901234567890"
  ];
  if (BLOCKED_SUPPLIERS.includes(receipt.supplier_wallet_address)) {
    throw new Error("Supplier Audit FAILED: This supplier is on the official blocked list.");
  }
}

// --- 3. THE MAIN API HANDLER ---
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const {
      projectId,
      expenditureID,
      category,
      amount,
      receiptJSON, // This is the full JSON receipt object
      supplierLat,
      supplierLon,
      approvedLat,
      approvedLon
    } = req.body;
    
    // --- RUNNING THE 5 AUDITS ---

    // 1. Duplicate Check (This should be in your smart contract, but we'll skip)
    // 2. Geofence Check
    const distance = getDistance(supplierLat, supplierLon, approvedLat, approvedLon);
    if (distance > 0.5) { // 500m radius
      return res.status(400).json({ error: `Geofence FAILED. Supplier is ${distance.toFixed(2)}km away.` });
    }

    // 3. Price Anomaly Check
    runPriceAnomalyCheck(receiptJSON, amount);
    
    // 4. AI Object Detection (Simulation)
    const aiResult = runAiModel(receiptJSON);
    if (receiptJSON.category === "Concrete" && aiResult.object_detected !== "cement-truck") {
      return res.status(400).json({ error: "AI Audit FAILED: Receipt is for 'Concrete' but AI did not detect a cement truck." });
    }
    
    // 5. Supplier Watchlist
    runSupplierWatchlist(receiptJSON);

    // --- ALL AUDITS PASSED ---
    
    // 1. Initialize Ethers
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const signer = new ethers.Wallet(SERVER_WALLET_KEY, provider);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
    
    // 2. Upload the JSON receipt to IPFS (or just use a placeholder)
    // For a real hackathon, you'd use a service like Pinata here.
    // For now, we'll just pass a placeholder CID.
    const finalReceiptCID = "Qm...SimulatedUploadSuccess";

    // 3. Call the Smart Contract
    const tx = await contract.logExpenditure(
      expenditureID,
      projectId,
      category,
      amount,
      finalReceiptCID
    );
    
    await tx.wait(); // Wait for the transaction to be mined

    // 4. Return Success
    res.status(200).json({ success: true, txHash: tx.hash });

  } catch (error) {
    // This catches errors from the audits or the blockchain
    console.error(error);
    res.status(500).json({ error: error.message });
  }
}