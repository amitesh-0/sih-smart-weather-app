import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export interface IngestedImage {
  filename: string;
  url: string;
  city: string;
  event: string;
  date: string;
  id: string;
}

export async function GET(req: NextRequest) {
  try {
    const imagesDir = path.join(
      process.cwd(),
      '..',
      'weather-ingestion-test',
      'weather-ingestion',
      'data',
      'images'
    );

    if (!fs.existsSync(imagesDir)) {
      return NextResponse.json({ images: [], error: 'Images directory not found' }, { status: 404 });
    }

    const files = fs.readdirSync(imagesDir);
    const imageFiles = files.filter(f => f.endsWith('.webp') || f.endsWith('.png') || f.endsWith('.jpg') || f.endsWith('.jpeg'));

    const searchParams = req.nextUrl.searchParams;
    const filterCity = searchParams.get('city')?.toLowerCase();
    const filterEvent = searchParams.get('event')?.toLowerCase();

    const images: IngestedImage[] = [];

    for (const file of imageFiles) {
      // Filename format: <City>_<event>_<date>_<hash>_0.webp
      // e.g.: Bhopal_rain_2026-09-03_0398269d_0.webp
      const nameWithoutExt = file.replace(/\.[^/.]+$/, '');
      const parts = nameWithoutExt.split('_');

      const city = parts[0] || 'Unknown';
      const event = parts[1] || 'general';
      const date = parts[2] || '';
      const id = parts[3] || '';

      if (filterCity && !city.toLowerCase().includes(filterCity)) {
        continue;
      }
      if (filterEvent && !event.toLowerCase().includes(filterEvent)) {
        continue;
      }

      images.push({
        filename: file,
        url: `/api/images/${encodeURIComponent(file)}`,
        city,
        event,
        date,
        id,
      });
    }

    // Sort newest date first if dates exist
    images.sort((a, b) => b.date.localeCompare(a.date));

    return NextResponse.json({
      total: images.length,
      images,
    });
  } catch (err: any) {
    console.error('Error fetching images:', err);
    return NextResponse.json({ error: 'Internal Server Error', details: err.message }, { status: 500 });
  }
}
