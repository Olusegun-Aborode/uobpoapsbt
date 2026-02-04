'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useState } from 'react';

export default function MintButton() {
    const { publicKey, connected } = useWallet();
    const [name, setName] = useState('');
    const [step, setStep] = useState<'input' | 'generating' | 'minting' | 'success'>('input');
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [certificateId, setCertificateId] = useState<number | null>(null);
    const [mintAddress, setMintAddress] = useState<string | null>(null);
    const [signature, setSignature] = useState<string | null>(null);
    const [assetAddress, setAssetAddress] = useState<string | null>(null);

    const generateCertificateImage = async (studentName: string, certId: number): Promise<string> => {
        return new Promise((resolve, reject) => {
            // Create canvas dynamically to avoid ref timing issues
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            if (!ctx) {
                reject(new Error('Canvas context not available'));
                return;
            }

            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.src = '/Certificate_v2.png';

            img.onload = () => {
                canvas.width = img.width;
                canvas.height = img.height;

                console.log('Certificate dimensions:', canvas.width, 'x', canvas.height);

                // Draw base certificate
                ctx.drawImage(img, 0, 0);

                // ===== DRAW STUDENT NAME =====
                ctx.font = 'bold 100px Arial, sans-serif';
                ctx.fillStyle = '#000000';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                const nameX = canvas.width / 2;
                const nameY = 660;

                ctx.fillText(studentName, nameX, nameY);
                console.log(`Drew name at (${nameX}, ${nameY}) with 100px font`);

                // ===== DRAW CERTIFICATE NUMBER =====
                ctx.font = 'bold 20px Arial, sans-serif';
                ctx.fillStyle = '#000000';
                ctx.textAlign = 'center';

                const certText = `#${String(certId).padStart(4, '0')}`;
                const certX = 1700;
                const certY = 1400;

                ctx.fillText(certText, certX, certY);
                console.log(`Drew cert number at (${certX}, ${certY}) with 20px font`);

                const dataUrl = canvas.toDataURL('image/png');
                resolve(dataUrl);
            };

            img.onerror = () => {
                reject(new Error('Failed to load certificate template'));
            };
        });
    };

    const handleGenerateCertificate = async () => {
        if (!name.trim()) {
            setError('Please enter your name');
            return;
        }

        setStep('generating');
        setError(null);

        try {
            // Get certificate ID
            const idResponse = await fetch('/api/get-next-cert-id');
            const { certificateId: certId } = await idResponse.json();
            setCertificateId(certId);

            // Generate certificate on frontend
            const imageDataUrl = await generateCertificateImage(name.trim(), certId);
            setGeneratedImage(imageDataUrl);

            // Extract base64 from data URL
            const base64Image = imageDataUrl.split(',')[1];

            // Upload to IPFS
            const uploadResponse = await fetch('/api/upload-to-ipfs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageBase64: base64Image,
                    name: name.trim(),
                    certificateId: certId
                }),
            });

            if (!uploadResponse.ok) throw new Error('Failed to upload to IPFS');

            const { metadataUri, imageUri } = await uploadResponse.json();

            setStep('minting');

            // Mint compressed SBT using Helius
            const mintResponse = await fetch('/api/mint-nft', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageUri,
                    metadataUri,
                    walletAddress: publicKey?.toString(),
                    name: name.trim(),
                    certificateId: certId,
                }),
            });

            if (!mintResponse.ok) throw new Error('Failed to mint NFT');

            const responseData = await mintResponse.json();
            setMintAddress(responseData.mintAddress);
            setSignature(responseData.signature);
            setAssetAddress(responseData.assetAddress);
            setStep('success');

        } catch (err: any) {
            console.error('Error:', err);
            setError(err.message || 'Something went wrong');
            setStep('input');
        }
    };

    if (step === 'input') {
        return (
            <div className="flex flex-col items-center gap-6">
                {!connected ? (
                    <>
                        <h2 className="text-2xl font-bold">Connect Your Wallet</h2>
                        <p className="text-gray-600">Connect your Phantom wallet to get started</p>
                        <WalletMultiButton className="!bg-purple-600 hover:!bg-purple-700" />
                    </>
                ) : (
                    <>
                        <h2 className="text-2xl font-bold">Enter Your Name</h2>
                        <p className="text-gray-600">Your name will appear on your certificate</p>

                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full max-w-md px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:outline-none text-lg"
                            maxLength={50}
                        />

                        <button
                            onClick={handleGenerateCertificate}
                            disabled={!name.trim()}
                            className="bg-purple-600 text-white px-8 py-4 rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-lg font-semibold transition-colors"
                        >
                            Generate My Certificate
                        </button>

                        {error && <p className="text-red-600 text-sm">{error}</p>}
                    </>
                )}
            </div>
        );
    }

    if (step === 'generating') {
        return (
            <div className="flex flex-col items-center gap-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                <h2 className="text-2xl font-bold">Generating Your Certificate...</h2>
                <p className="text-gray-600">Creating personalized certificate</p>
            </div>
        );
    }

    if (step === 'minting') {
        return (
            <div className="flex flex-col items-center gap-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
                <h2 className="text-2xl font-bold">Minting Your NFT...</h2>
                <p className="text-gray-600">Uploading to IPFS and minting on Solana</p>
                {generatedImage && <img src={generatedImage} alt="Certificate" className="w-full max-w-md rounded-lg shadow-lg mt-4" />}
            </div>
        );
    }

    if (step === 'success') {
        return (
            <div className="flex flex-col items-center gap-4">
                <div className="text-6xl">🎉</div>
                <h2 className="text-3xl font-bold text-green-600">Success!</h2>
                <p className="text-xl">Your POAP has been minted, {name}!</p>
                <p className="text-sm text-gray-600">Certificate #{certificateId?.toString().padStart(4, '0')}</p>
                {generatedImage && <img src={generatedImage} alt="Certificate" className="w-full max-w-md rounded-lg shadow-lg" />}

                <div className="flex flex-col gap-3 mt-4 w-full px-4">
                    <a
                        href={`https://explorer.solana.com/tx/${signature}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-blue-600 text-center text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors w-full"
                    >
                        View Transaction (Proof)
                    </a>

                    {assetAddress && (
                        <a
                            href={`https://explorer.solana.com/address/${assetAddress}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-purple-600 text-center text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors w-full"
                        >
                            View NFT (Asset)
                        </a>
                    )}

                    <button
                        onClick={() => {
                            setStep('input');
                            setName('');
                            setGeneratedImage(null);
                            setCertificateId(null);
                            setMintAddress(null);
                            setSignature(null);
                            setAssetAddress(null);
                        }}
                        className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors w-full"
                    >
                        Mint Another
                    </button>
                </div>
            </div>
        );
    }

    return null;
}
