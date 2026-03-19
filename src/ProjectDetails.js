// src/ProjectDetails.js
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { BrowserProvider, Contract, formatUnits } from 'ethers';
import FundTrackerABI from './abi.json';

// --- SET YOUR CONTRACT ADDRESS ---
const contractAddress = "0x0F521b6f91a52D0376f83F51075eE9816085C942";
const IPFS_GATEWAY_PREFIX = "https://gateway.pinata.cloud/ipfs/"; 

function ProjectDetails() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [reports, setReports] = useState([]);
  const [expenditures, setExpenditures] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProjectData = async () => {
      if (!window.ethereum || !projectId) return;

      setLoading(true);
      try {
        const provider = new BrowserProvider(window.ethereum);
        const contract = new Contract(contractAddress, FundTrackerABI, provider);

        // Fetch all data from the contract
        const [projData, reportData, contractExpenditures] = await Promise.all([
          contract.projects(projectId),
          contract.getReportsForProject(projectId),
          contract.getExpendituresForProject(projectId)
        ]);

        setProject(projData);
        setReports(reportData);

        // --- Fetch IPFS data for each expenditure ---
        const detailedExpenditures = await Promise.all(
          contractExpenditures.map(async (exp) => {
            try {
              const response = await fetch(`${IPFS_GATEWAY_PREFIX}${exp.receiptCID}`);
              if (!response.ok) throw new Error("IPFS fetch failed");
              const ipfsData = await response.json();
              return { ...exp, ...ipfsData };
            } catch (err) {
              return { ...exp, supplierName: "Error: Could not load IPFS data." };
            }
          })
        );
        setExpenditures(detailedExpenditures.reverse()); // Show newest first

      } catch (error) {
        console.error("Error fetching project details:", error);
      }
      setLoading(false);
    };

    loadProjectData();
  }, [projectId]); 

  const getIpfsUrl = (cid) => `${IPFS_GATEWAY_PREFIX}${cid}`;

  if (loading) return <p style={{color: 'white'}}>Loading project timeline...</p>;
  if (!project || project.status === "") return <p style={{color: 'white'}}>Project not found (ID: {projectId})</p>;

  return (
    <div className="DetailsPage">
      {/* --- Left Column (Summary) --- */}
      <div className="DetailsSummary">
        <h2>{project.projectName}</h2>
        <span className={`StatusBadge status-${project.status.replace(/\s+/g, '')}`}>
          {project.status}
        </span>
        <p><strong>Contractor:</strong> {project.contractorWallet}</p>
        <p><strong>Final Budget:</strong> {formatUnits(project.totalBudget, 6)} USDC</p>
        <p><strong>Budget Spent:</strong> {formatUnits(project.budgetSpent, 6)} USDC</p>
        <p><strong>Estimated Budget:</strong> {formatUnits(project.estimatedBudget, 6)} USDC</p>
      </div>

      {/* --- Right Column (Timeline) --- */}
      <div className="DetailsTimeline">
        <div className="TimelineSection">
          <h3>Phase 1: Project Reports</h3>
          {reports.length === 0 ? <p>No reports submitted.</p> : reports.map((report, index) => (
            <div key={index} className="TimelineCard">
              <strong>{report.reportName}</strong>
              <p>CID: <a href={getIpfsUrl(report.reportCID)} target="_blank" rel="noopener noreferrer">{report.reportCID}</a></p>
              <small>Timestamp: {new Date(Number(report.timestamp) * 1000).toLocaleString()}</small>
            </div>
          ))}
        </div>

        <div className="TimelineSection">
          <h3>Phase 3: Payment Log</h3>
          {expenditures.length === 0 ? <p>No expenditures logged.</p> : expenditures.map((exp, index) => (
            <div key={index} className="TimelineCard">
              <strong style={{ fontSize: '1.2em' }}>
                {exp.category} - {formatUnits(exp.amount, 6)} USDC
              </strong>
              <div style={{ marginLeft: '10px', marginTop: '10px' }}>
                <p><strong>Supplier:</strong> {exp.supplierName || 'N/A'}</p>
                <p><strong>Material:</strong> {exp.material || 'N/A'}</p>
                <p><strong>Delivered:</strong> {exp.deliveryTimestamp ? new Date(exp.deliveryTimestamp).toLocaleString() : 'N/A'}</p>
              </div>
              <small style={{ color: '#E0E0FF', marginTop: '10px', display: 'block' }}>
                Expenditure ID: {exp.expenditureID} | 
                Receipt: <a href={getIpfsUrl(exp.receiptCID)} target="_blank" rel="noopener noreferrer">View JSON</a>
              </small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ProjectDetails;