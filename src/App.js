// src/App.js
import { useState, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { BrowserProvider, Contract } from 'ethers';
import FundTrackerABI from './abi.json';

// --- Import Pages ---
import CitizenPortal from './CitizenPortal';
import AdminPage from './AdminPage';
import ContractorPage from './ContractorPage';
import ProjectDetails from './ProjectDetails';

// --- Import CSS ---
import './App.css';

// --- SET YOUR ADDRESSES ---
const contractAddress = "0x0F521b6f91a52D0376f83F51075eE9816085C942";
const adminAddress = "0x269104846C7576e40198269477b2B4A632A1fea5"; 

function App() {
  const [walletAddress, setWalletAddress] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [projects, setProjects] = useState([]);
  const [provider, setProvider] = useState(null); 

  // --- Fetch projects directly from the contract ---
  const fetchProjects = async (currentProvider) => {
    const prov = currentProvider || new BrowserProvider(window.ethereum);
    if (!prov) return console.log("No provider available");
    
    try {
      const contract = new Contract(contractAddress, FundTrackerABI, prov);
      const projectCount = await contract.getProjectCount();
      const fetchedProjects = [];

      for (let i = 0; i < projectCount; i++) {
        const projectID = await contract.allProjectIDs(i);
        const project = await contract.projects(projectID);
        
        fetchedProjects.push({
          id: project.projectID,
          name: project.projectName,
          status: project.status,
          totalBudget: project.totalBudget.toString(), 
          budgetSpent: project.budgetSpent.toString(),
          estimatedBudget: project.estimatedBudget.toString()
        });
      }
      setProjects(fetchedProjects);
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  };
  
  // --- Check wallet connection on load ---
  const init = async () => {
    if (typeof window.ethereum !== 'undefined') {
      const prov = new BrowserProvider(window.ethereum);
      setProvider(prov);
      await fetchProjects(prov); // Load projects on page load

      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      if (accounts.length > 0) {
        const address = accounts[0];
        setWalletAddress(address);
        if (address.toLowerCase() === adminAddress.toLowerCase()) {
          setIsAdmin(true);
        }
      }
    }
  };
  
  useEffect(() => {
    init();
  }, []);

  // --- Connect Wallet Function ---
  const connectWallet = async () => {
    if (provider) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        const address = accounts[0];
        setWalletAddress(address);
        if (address.toLowerCase() === adminAddress.toLowerCase()) {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
        }
        await fetchProjects(provider);
      } catch (error) {
        console.error("Error connecting wallet:", error);
      }
    } else {
      alert('MetaMask is not installed. Please install it to use this app.');
    }
  };

  return (
    <div className="AppContainer">
      <header className="AppHeader">
        <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>
          <h1>GovFund Track</h1>
        </Link>
        {walletAddress ? (
          <div className="WalletInfo">{walletAddress.substring(0, 6)}...{walletAddress.substring(38)}</div>
        ) : (
          <button onClick={connectWallet} className="ConnectButton">
            Connect Wallet
          </button>
        )}
      </header>
      
      <nav className="AppNav">
        <Link to="/">Citizen Portal</Link>
        <Link to="/contractor">Contractor Portal</Link>
        {/* Admin link is now shown based on wallet check */}
        {isAdmin && <Link to="/admin">Admin Portal</Link>}
      </nav>

      <Routes>
        <Route path="/" element={<CitizenPortal projects={projects} />} />
        <Route path="/contractor" element={<ContractorPage projects={projects} walletAddress={walletAddress} />} />
        {/* Admin page is now protected by wallet check */}
        <Route path="/admin" element={<AdminPage walletAddress={walletAddress} />} />
        <Route path="/project/:projectId" element={<ProjectDetails />} />
      </Routes>
    </div>
  );
}
export default App;