import { Connection, Keypair, PublicKey, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import {
    createCreateTreeInstruction,
    PROGRAM_ID as BUBBLEGUM_PROGRAM_ID,
} from '@metaplex-foundation/mpl-bubblegum';
import {
    SPL_ACCOUNT_COMPRESSION_PROGRAM_ID,
    SPL_NOOP_PROGRAM_ID,
    createAllocTreeIx,
} from '@solana/spl-account-compression';
import * as fs from 'fs';

async function createMerkleTree() {
    try {
        // Load your wallet from environment
        const privateKeyArray = JSON.parse(process.env.SOLANA_PRIVATE_KEY || '[]');
        if (privateKeyArray.length === 0) {
            throw new Error('SOLANA_PRIVATE_KEY not found in environment');
        }

        const payer = Keypair.fromSecretKey(new Uint8Array(privateKeyArray));

        const connection = new Connection(
            process.env.NEXT_PUBLIC_RPC_ENDPOINT || 'https://api.mainnet-beta.solana.com',
            'confirmed'
        );

        console.log('🌳 Creating Merkle Tree for Compressed SBTs...');
        console.log('Payer:', payer.publicKey.toString());

        // Check balance
        const balance = await connection.getBalance(payer.publicKey);
        console.log('Balance:', balance / 1e9, 'SOL');

        if (balance < 0.01 * 1e9) {
            throw new Error('Insufficient balance. Need at least 0.01 SOL');
        }

        // Generate new keypair for the tree
        const treeKeypair = Keypair.generate();
        const [treeAuthority] = PublicKey.findProgramAddressSync(
            [treeKeypair.publicKey.toBuffer()],
            BUBBLEGUM_PROGRAM_ID
        );

        console.log('Tree Address:', treeKeypair.publicKey.toString());
        console.log('Tree Authority:', treeAuthority.toString());

        // Tree configuration for ~100-1000 mints
        const maxDepth = 14; // Supports up to 16,384 mints
        const maxBufferSize = 64;
        const canopyDepth = 0;

        console.log('Tree Config:', { maxDepth, maxBufferSize, canopyDepth });

        // Create the tree account allocation instruction
        const allocTreeIx = await createAllocTreeIx(
            connection,
            treeKeypair.publicKey,
            payer.publicKey,
            { maxDepth, maxBufferSize },
            canopyDepth
        );

        // Initialize the tree instruction
        const createTreeIx = createCreateTreeInstruction(
            {
                treeAuthority,
                merkleTree: treeKeypair.publicKey,
                payer: payer.publicKey,
                treeCreator: payer.publicKey,
                logWrapper: SPL_NOOP_PROGRAM_ID,
                compressionProgram: SPL_ACCOUNT_COMPRESSION_PROGRAM_ID,
            },
            {
                maxBufferSize,
                maxDepth,
                public: false,
            }
        );

        // Send transaction
        console.log('Sending transaction...');
        const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
        const tx = new Transaction()
            .add(allocTreeIx)
            .add(createTreeIx);

        tx.recentBlockhash = blockhash;
        tx.feePayer = payer.publicKey;

        const signature = await sendAndConfirmTransaction(
            connection,
            tx,
            [payer, treeKeypair],
            { commitment: 'confirmed' }
        );

        console.log('✅ Tree created successfully!');
        console.log('Signature:', signature);
        console.log('Tree Address:', treeKeypair.publicKey.toString());

        // Save tree address for later use
        const treeData = {
            treeAddress: treeKeypair.publicKey.toString(),
            treeAuthority: treeAuthority.toString(),
            maxDepth,
            maxBufferSize,
            canopyDepth,
            createdAt: new Date().toISOString(),
            signature,
        };

        fs.writeFileSync(
            '.tree-address.json',
            JSON.stringify(treeData, null, 2)
        );

        console.log('\n📝 Tree address saved to .tree-address.json');
        console.log('\n⚠️  IMPORTANT: Add this to your .env.local file:');
        console.log(`MERKLE_TREE_ADDRESS=${treeKeypair.publicKey.toString()}`);

        return treeKeypair.publicKey.toString();
    } catch (error) {
        console.error('❌ Error creating tree:', error);
        throw error;
    }
}

// Run if called directly
if (require.main === module) {
    createMerkleTree()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error(error);
            process.exit(1);
        });
}

export { createMerkleTree };
