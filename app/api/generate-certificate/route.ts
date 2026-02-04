import { NextRequest, NextResponse } from 'next/server';
import { createCanvas, loadImage } from 'canvas';
import path from 'path';

export async function POST(req: NextRequest) {
    try {
        const { name, certificateId } = await req.json();

        if (!name || name.trim() === '') {
            return NextResponse.json(
                { error: 'Name is required' },
                { status: 400 }
            );
        }

        console.log('=== CERTIFICATE GENERATION START ===');
        console.log('Name:', name);
        console.log('Certificate ID:', certificateId);

        const baseImagePath = path.join(process.cwd(), 'public', 'Certificate_v2.png');
        const image = await loadImage(baseImagePath);

        const width = image.width;
        const height = image.height;

        console.log('Image dimensions:', width, 'x', height);

        const canvas = createCanvas(width, height);
        const ctx = canvas.getContext('2d');

        // Force high-quality rendering
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Draw base certificate at EXACT dimensions
        ctx.drawImage(image, 0, 0, width, height);

        // ===== DRAW STUDENT NAME - 800px =====
        ctx.font = 'bold 800px Arial, sans-serif';
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const nameX = width / 2;
        const nameY = 660;

        ctx.fillText(name, nameX, nameY);
        console.log(`Drew name "${name}" at (${nameX}, ${nameY}) with font 800px`);

        // ===== DRAW CERTIFICATE NUMBER - 350px =====
        ctx.font = 'bold 350px Arial, sans-serif';
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';

        const certNumberText = `#${String(certificateId).padStart(4, '0')}`;
        const certIdX = 1700;
        const certIdY = 1400;

        ctx.fillText(certNumberText, certIdX, certIdY);
        console.log(`Drew cert number "${certNumberText}" at (${certIdX}, ${certIdY}) with font 350px`);

        // Convert to buffer
        const buffer = canvas.toBuffer('image/png');
        const base64Image = buffer.toString('base64');

        console.log('Buffer size:', buffer.length, 'bytes');
        console.log('=== CERTIFICATE GENERATION COMPLETE ===');

        return NextResponse.json({
            success: true,
            image: `data:image/png;base64,${base64Image}`,
            imageBuffer: base64Image
        });

    } catch (error: any) {
        console.error('=== ERROR GENERATING CERTIFICATE ===');
        console.error(error);
        return NextResponse.json(
            { error: error.message || 'Failed to generate certificate' },
            { status: 500 }
        );
    }
}
