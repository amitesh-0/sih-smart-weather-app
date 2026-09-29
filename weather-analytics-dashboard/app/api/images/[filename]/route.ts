import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await context.params;
    const safeFilename = path.basename(decodeURIComponent(filename));

    const filePath = path.join(
      process.cwd(),
      '..',
      'weather-ingestion-test',
      'weather-ingestion',
      'data',
      'images',
      safeFilename
    );

    if (!fs.existsSync(filePath)) {
      return new NextResponse('Image not found', { status: 404 });
    }

    const fileBuffer = fs.readFileSync(filePath);

    let contentType = 'image/webp';
    if (safeFilename.endsWith('.png')) contentType = 'image/png';
    else if (safeFilename.endsWith('.jpg') || safeFilename.endsWith('.jpeg')) contentType = 'image/jpeg';

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=43200',
      },
    });
  } catch (err: any) {
    console.error('Error streaming image:', err);
    return new NextResponse('Error loading image', { status: 500 });
  }
}
