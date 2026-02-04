import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { createSignerFromKeypair, signerIdentity, generateSigner } from '@metaplex-foundation/umi';
import { createCollection } from '@metaplex-foundation/mpl-core';
import { base58 } from '@metaplex-foundation/umi/serializers';
import * as fs from 'fs';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function createCoreCollection() {
    try {
        console.log('🏛️ Creating Metaplex Core Collection...');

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

        // 3. Generate Collection Signer
        const collectionSigner = generateSigner(umi);
        console.log('Collection Address:', collectionSigner.publicKey.toString());

        // 4. Create Collection Asset
        // We create a collection with a name and empty URI for now.
        // In a real flow, you'd upload a collection image/metadata first.
        console.log('Minting Collection Asset...');

        const tx = await createCollection(umi, {
            collection: collectionSigner,
            name: 'Blockchain in Action 2026',
            uri: '', // Empty URI for now, can be updated later
        }).sendAndConfirm(umi);

        console.log('✅ Collection Created!');
        const signature = base58.deserialize(tx.signature)[0];
        console.log('Signature:', signature);

        // Save collection address
        const collectionData = {
            address: collectionSigner.publicKey.toString(),
            name: 'Blockchain in Action 2026',
            createdAt: new Date().toISOString()
        };

        fs.writeFileSync('.core-collection.json', JSON.stringify(collectionData, null, 2));
        console.log('Saved to .core-collection.json');
        console.log(`\nIMPORTANT: Add this to your env vars:\nCORE_COLLECTION_ADDRESS=${collectionSigner.publicKey.toString()}`);

    } catch (error) {
        console.error('Error creating collection:', error);
        throw error; // Re-throw to be caught by the .catch block below
    }
}

// Run directly
createCoreCollection()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
