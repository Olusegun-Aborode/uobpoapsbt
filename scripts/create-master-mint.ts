import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { createMint, getMint } from '@solana/spl-token';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function createMasterTokenMint() {
    try {
        console.log('🪙 Creating Master Token Mint for SBT Certificates...');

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

        console.log('Payer:', payer.publicKey.toString());

        // Check balance
        const balance = await connection.getBalance(payer.publicKey);
        console.log('Balance:', balance / 1e9, 'SOL');

        if (balance < 0.01 * 1e9) {
            throw new Error('Insufficient balance. Need at least 0.01 SOL');
        }

        // Create the master token mint
        // decimals = 0 (each certificate is 1 whole token)
        // mintAuthority = you (can mint more certificates)
        // freezeAuthority = you (can freeze accounts = make non-transferrable)
        console.log('Creating token mint...');

        const mint = await createMint(
            connection,
            payer,
            payer.publicKey, // mint authority
            payer.publicKey, // freeze authority (CRITICAL for SBT)
            0 // 0 decimals = whole tokens only
        );

        console.log('✅ Master Token Mint Created!');
        console.log('Mint Address:', mint.toString());

        // Verify the mint
        const mintInfo = await getMint(connection, mint);
        console.log('\nMint Info:');
        console.log('- Decimals:', mintInfo.decimals);
        console.log('- Mint Authority:', mintInfo.mintAuthority?.toString());
        console.log('- Freeze Authority:', mintInfo.freezeAuthority?.toString());
        console.log('- Supply:', mintInfo.supply.toString());

        // Save mint address for later use
        const mintData = {
            mintAddress: mint.toString(),
            mintAuthority: payer.publicKey.toString(),
            freezeAuthority: payer.publicKey.toString(),
            decimals: 0,
            createdAt: new Date().toISOString(),
        };

        fs.writeFileSync(
            '.token-mint.json',
            JSON.stringify(mintData, null, 2)
        );

        console.log('\n📝 Mint address saved to .token-mint.json');
        console.log('\n⚠️  IMPORTANT: Add this to your .env.local file:');
        console.log(`TOKEN_MINT_ADDRESS=${mint.toString()}`);

        return mint.toString();
    } catch (error) {
        console.error('❌ Error creating master mint:', error);
        throw error;
    }
}

// Run the function
createMasterTokenMint()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
