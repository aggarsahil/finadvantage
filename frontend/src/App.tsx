import { useState } from 'react'
import { ClerkProvider, SignedIn, SignedOut, RedirectToSignIn, UserButton } from '@clerk/clerk-react'
import FileUpload from './components/FileUpload'
import ReconciliationResult from './components/ReconciliationResult'
import AdminDashboard from './components/AdminDashboard'
import { useAuthUser } from './hooks/useAuth'

const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

function AppContent() {
  const [view, setView] = useState('upload')
  const [ledgerData, setLedgerData] = useState(null)
  const [statementData, setStatementData] = useState(null)
  const [ledgerFileName, setLedgerFileName] = useState('')
  const [statementFileName, setStatementFileName] = useState('')
  const { isAdmin } = useAuthUser()

  const handleUploadComplete = (data) => {
    if (data?.ledgerData && data?.statementData) {
      setLedgerData(data.ledgerData)
      setStatementData(data.statementData)
      setLedgerFileName(data.ledgerFileName)
      setStatementFileName(data.statementFileName)
      setView('result')
    }
  }

  const handleBack = () => {
    setView('upload')
    setLedgerData(null)
    setStatementData(null)
    setLedgerFileName('')
    setStatementFileName('')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-slate-300">
      <header className="bg-slate-800 text-white text-center py-12 px-4 shadow-md flex flex-col items-center relative">
        <div className="absolute top-4 right-6">
          <UserButton />
        </div>
        <h1 className="m-0 text-4xl font-semibold">Bank Reconciliation Tool</h1>
        <p className="mt-2 text-lg opacity-90">Compare your bank ledger with bank statements</p>
      </header>

      <main className="p-8 max-w-7xl mx-auto">
        {isAdmin ? (
          <AdminDashboard />
        ) : view === 'upload' ? (
          <FileUpload onUploadComplete={handleUploadComplete} />
        ) : (
          <ReconciliationResult
            ledgerData={ledgerData}
            statementData={statementData}
            ledgerFileName={ledgerFileName}
            statementFileName={statementFileName}
            onBack={handleBack}
          />
        )}
      </main>
    </div>
  )
}

function App() {
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
      <SignedIn>
        <AppContent />
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </ClerkProvider>
  )
}

export default App
