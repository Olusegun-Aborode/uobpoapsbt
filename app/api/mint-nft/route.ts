```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { createSignerFromKeypair, signerIdentity, generateSigner, publicKey } from '@metaplex-foundation/umi';
import { create, fetchCollection } from '@metaplex-foundation/mpl-core';
import { base58 } from '@metaplex-foundation/umi/serializers';

export async function POST(req: NextRequest) {
    try {
        const { imageUri, metadataUri, walletAddress, name, certificateId } = await req.json();

        if (!walletAddress || !imageUri || !metadataUri) {
            return NextResponse.json(
                { error: 'Missing required parameters' },
                { status: 400 }
            );
        }

        console.log('=== MINTING METAPLEX CORE NFT (SBT) ===');
        console.log('Recipient:', walletAddress);
        console.log('Name:', name);
        console.log('Certificate ID:', certificateId);
        console.log('Metadata URI:', metadataUri);

        // 1. Setup Umi
        const rpcUrl = process.env.NEXT_PUBLIC_RPC_ENDPOINT || 'https://api.mainnet-beta.solana.com';
        const umi = createUmi(rpcUrl);

        // 2. Load Wallet
        const privateKeyArray = JSON.parse(process.env.SOLANA_PRIVATE_KEY || '[]');
        if (privateKeyArray.length === 0) {
            throw new Error('SOLANA_PRIVATE_KEY not configured');
        }

        const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(privateKeyArray));
        const signer = createSignerFromKeypair(umi, keypair);
        umi.use(signerIdentity(signer));

        // 3. Generate Asset Signer
        const asset = generateSigner(umi);
        const recipient = publicKey(walletAddress);

        // Hardcoded collection address for "Blockchain in Action 2026"
        // Ideally this comes from env vars, but we'll hardcode for simplicity/stability
        const collectionAddress = publicKey('8ytc5bF5MgcTuEArCX8zsjJ8zxedQh2ZehViMrgB9ynL');

        // Fetch Collection
        const collection = await fetchCollection(umi, collectionAddress);

        console.log('Asset Address:', asset.publicKey.toString());
        console.log('Collection:', collectionAddress.toString());

        // 4. Mint Core NFT (Soulbound + Collection)
        const tx = await create(umi, {
            asset,
            name: `Blockchain in Action - ${ name } `,
            uri: metadataUri,
            owner: recipient,
            collection: collection, // Pass full object
            plugins: [
                {
                    type: 'PermanentFreezeDelegate',
                    frozen: true,
                    authority: { type: 'Address', address: signer.publicKey },
                },
            ],
        }).sendAndConfirm(umi);

        console.log('✅ Metaplex Core NFT minted successfully!');

        // Extract signature
        const signature = base58.deserialize(tx.signature)[0];
        console.log('Signature:', signature);

        return NextResponse.json({
            success: true,
            signature,
            assetAddress: asset.publicKey.toString(),
            mintAddress: asset.publicKey.toString(), // For compatibility
            soulbound: true,
            standard: 'Metaplex Core',
            cost: '~0.0037 SOL',
            explorerUrl: `https://explorer.solana.com/tx/${signature}`,
assetExplorerUrl: `https://explorer.solana.com/address/${asset.publicKey.toString()}`,
        });

    } catch (error: any) {
    console.error('=== ERROR MINTING METAPLEX CORE ===');
    console.error(error);

    return NextResponse.json(
        {
            error: error.message || 'Failed to mint Core NFT',
            details: error.toString(),
        },
        { status: 500 }
    );
}
}
