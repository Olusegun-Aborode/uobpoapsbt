import { NextRequest, NextResponse } from 'next/server';

let counter = 1;

export async function GET(req: NextRequest) {
    const certId = counter;
    counter++;

    return NextResponse.json({ certificateId: certId });
}
