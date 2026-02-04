import { NextRequest, NextResponse } from 'next/server';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import {
    createAssociatedTokenAccountInstruction,
    createMintToInstruction,
    createFreezeAccountInstruction,
    createThawAccountInstruction,
    getAssociatedTokenAddress,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import { Transaction, sendAndConfirmTransaction } from '@solana/web3.js';

export async function POST(req: NextRequest) {
    try {
        const { imageUri, metadataUri, walletAddress, name, certificateId } = await req.json();

        if (!walletAddress || !imageUri || !metadataUri) {
            return NextResponse.json(
                { error: 'Missing required parameters' },
                { status: 400 }
            );
        }

        console.log('=== MINTING FROZEN SPL TOKEN SBT ===');
        console.log('Recipient:', walletAddress);
        console.log('Name:', name);
        console.log('Certificate ID:', certificateId);

        // Load your wallet
        const privateKeyArray = JSON.parse(process.env.SOLANA_PRIVATE_KEY || '[]');
        if (privateKeyArray.length === 0) {
            throw new Error('SOLANA_PRIVATE_KEY not configured');
        }

        const payer = Keypair.fromSecretKey(new Uint8Array(privateKeyArray));

        const connection = new Connection(
            process.env.NEXT_PUBLIC_RPC_ENDPOINT || 'https://api.mainnet-beta.solana.com',
            'confirmed'
        );

        // Load master token mint address
        const mintAddressStr = process.env.TOKEN_MINT_ADDRESS;
        if (!mintAddressStr) {
            throw new Error('TOKEN_MINT_ADDRESS not configured. Run create-master-mint script first.');
        }

        const mint = new PublicKey(mintAddressStr);
        const recipient = new PublicKey(walletAddress);

        console.log('Master Mint:', mint.toString());

        // Get associated token account address for recipient
        const recipientTokenAccount = await getAssociatedTokenAddress(
            mint,
            recipient,
            false,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
        );

        console.log('Recipient Token Account:', recipientTokenAccount.toString());

        // Check if token account exists
        const accountInfo = await connection.getAccountInfo(recipientTokenAccount);

        const transaction = new Transaction();

        // Create token account if it doesn't exist
        if (!accountInfo) {
            console.log('Creating associated token account...');
            transaction.add(
                createAssociatedTokenAccountInstruction(
                    payer.publicKey, // payer
                    recipientTokenAccount, // associated token account
                    recipient, // owner
                    mint, // mint
                    TOKEN_PROGRAM_ID,
                    ASSOCIATED_TOKEN_PROGRAM_ID
                )
            );
        } else {
            console.log('Token account already exists. Thawing account...');
            transaction.add(
                createThawAccountInstruction(
                    recipientTokenAccount,
                    mint,
                    payer.publicKey,
                    [],
                    TOKEN_PROGRAM_ID
                )
            );
        }

        // Mint 1 token to the recipient
        console.log('Minting 1 certificate token...');
        transaction.add(
            createMintToInstruction(
                mint, // mint
                recipientTokenAccount, // destination
                payer.publicKey, // mint authority
                1, // amount (1 token, 0 decimals)
                [],
                TOKEN_PROGRAM_ID
            )
        );

        // CRITICAL: Freeze the account to make it non-transferrable (SBT)
        console.log('Freezing token account (making it soulbound)...');
        transaction.add(
            createFreezeAccountInstruction(
                recipientTokenAccount, // account to freeze
                mint, // mint
                payer.publicKey, // freeze authority
                [],
                TOKEN_PROGRAM_ID
            )
        );

        // Send transaction
        console.log('Sending transaction...');
        const signature = await sendAndConfirmTransaction(
            connection,
            transaction,
            [payer],
            { commitment: 'confirmed' }
        );

        console.log('✅ Frozen SPL Token SBT minted successfully!');
        console.log('Signature:', signature);
        console.log('Token Account:', recipientTokenAccount.toString());

        return NextResponse.json({
            success: true,
            signature,
            tokenAccount: recipientTokenAccount.toString(),
            mintAddress: mint.toString(),
            frozen: true,
            soulbound: true,
            cost: '~0.002 SOL',
            explorerUrl: `https://explorer.solana.com/tx/${signature}`,
            tokenExplorerUrl: `https://explorer.solana.com/address/${recipientTokenAccount.toString()}`,
        });

    } catch (error: any) {
        console.error('=== ERROR MINTING FROZEN SPL TOKEN SBT ===');
        console.error(error);

        return NextResponse.json(
            {
                error: error.message || 'Failed to mint SBT',
                details: error.toString(),
            },
            { status: 500 }
        );
    }
}
