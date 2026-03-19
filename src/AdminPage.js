// src/AdminPage.js
import AdminPortal from './AdminPortal'; 

// Your Admin Wallet Address
const adminAddress = "0x269104846C7576e40198269477b2B4A632A1fea5";

function AdminPage({ walletAddress }) {
  // Check if the connected wallet is the admin
  const isAdmin = walletAddress?.toLowerCase() === adminAddress.toLowerCase();

  return (
    <div className="AdminPage">
      {isAdmin ? (
        <div className="AdminPortalCard">
          <AdminPortal walletAddress={walletAddress} />
        </div>
      ) : (
        <div>
          <h2>Admin Portal</h2>
          <p style={{color: 'white'}}>Please connect the designated Admin wallet (`{adminAddress}`) to access this page.</p>
        </div>
      )}
    </div>
  );
}

export default AdminPage;