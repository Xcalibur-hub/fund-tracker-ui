// src/ContractorPage.js
import ContractorPortal from './ContractorPortal'; // The component with the bidding forms

function ContractorPage({ projects, walletAddress }) {
  return (
    <div>
      {/* The ContractorPortal component already has the logic 
        to only show projects that are "Bidding".
      */}
      <ContractorPortal projects={projects} walletAddress={walletAddress} />

      {/* We can add a message if no bidding projects are found */}
      {projects.filter(p => p.status === "Bidding").length === 0 && (
        <div>
          <h2>Contractor Portal</h2>
          <p>There are currently no projects open for bidding.</p>
        </div>
      )}
    </div>
  );
}

export default ContractorPage;