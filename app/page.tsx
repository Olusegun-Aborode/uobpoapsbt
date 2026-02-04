import MintButton from '@/components/MintButton';

export default function Home() {
    return (
        <main className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 py-12 px-4">
            <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl p-8 md:p-12">
                <div className="text-center mb-8">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                        Blockchain in Action
                    </h1>
                    <h2 className="text-xl md:text-2xl text-gray-700 mb-2">
                        Practical Applications and Essential Theory
                    </h2>
                    <p className="text-gray-600">Claim Your Proof of Attendance NFT</p>
                    <p className="text-sm text-gray-500 mt-2">Issued by FrontierTechX</p>
                </div>

                <div className="mb-8 flex justify-center">
                    <div className="relative">
                        <div className="w-72 h-72 bg-gradient-to-br from-purple-100 to-blue-100 rounded-lg flex items-center justify-center">
                            <span className="text-6xl">🎓</span>
                        </div>
                        <div className="absolute -bottom-2 -right-2 bg-purple-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                            Free to Mint
                        </div>
                    </div>
                </div>

                <MintButton />

                <div className="mt-12 pt-8 border-t border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center text-sm text-gray-600">
                        <div>
                            <div className="text-2xl mb-2">⛓️</div>
                            <p className="font-semibold">On-Chain Certificate</p>
                            <p>Permanently recorded on Solana</p>
                        </div>
                        <div>
                            <div className="text-2xl mb-2">💸</div>
                            <p className="font-semibold">No Gas Fees</p>
                            <p>Completely free to mint</p>
                        </div>
                        <div>
                            <div className="text-2xl mb-2">🔐</div>
                            <p className="font-semibold">Your Wallet</p>
                            <p>You own it, not us</p>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
