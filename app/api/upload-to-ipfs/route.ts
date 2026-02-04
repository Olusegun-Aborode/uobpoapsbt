import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
    try {
        const { imageBase64, name, certificateId } = await req.json();

        const imageBuffer = Buffer.from(imageBase64, 'base64');

        // Upload image to Pinata
        const formData = new FormData();
        const blob = new Blob([imageBuffer], { type: 'image/png' });
        formData.append('file', blob, `${name.replace(/\s+/g, '-')}-cert-${certificateId}.png`);

        const pinataImageResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.PINATA_JWT}`,
            },
            body: formData,
        });

        if (!pinataImageResponse.ok) {
            throw new Error('Failed to upload image to IPFS');
        }

        const imageData = await pinataImageResponse.json();
        const imageUri = `https://gateway.pinata.cloud/ipfs/${imageData.IpfsHash}`;

        // Create metadata
        const metadata = {
            name: `Blockchain in Action - ${name}`,
            symbol: 'BCHAIN',
            description: `Proof of Attendance for ${name} - Blockchain in Action workshop by FrontierTechX`,
            image: imageUri,
            attributes: [
                {
                    trait_type: 'Recipient',
                    value: name,
                },
                {
                    trait_type: 'Certificate Number',
                    value: `#${String(certificateId).padStart(4, '0')}`,
                },
                {
                    trait_type: 'Event',
                    value: 'Blockchain in Action',
                },
                {
                    trait_type: 'Organizer',
                    value: 'FrontierTechX',
                },
                {
                    trait_type: 'Date',
                    value: '6th February 2026',
                },
            ],
            properties: {
                files: [
                    {
                        uri: imageUri,
                        type: 'image/png',
                    },
                ],
                category: 'image',
            },
        };

        // Upload metadata to IPFS
        const metadataResponse = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.PINATA_JWT}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(metadata),
        });

        if (!metadataResponse.ok) {
            throw new Error('Failed to upload metadata to IPFS');
        }

        const metadataData = await metadataResponse.json();
        const metadataUri = `https://gateway.pinata.cloud/ipfs/${metadataData.IpfsHash}`;

        return NextResponse.json({
            success: true,
            imageUri,
            metadataUri,
        });

    } catch (error) {
        console.error('Error uploading to IPFS:', error);
        return NextResponse.json(
            { error: 'Failed to upload to IPFS' },
            { status: 500 }
        );
    }
}
