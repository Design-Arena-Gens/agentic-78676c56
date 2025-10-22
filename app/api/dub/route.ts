import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { cleanupWorkspace, dubVideo } from '@/lib/dubbing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const targetLanguage = (formData.get('targetLanguage') as string) ?? 'Spanish';

    if (!(file instanceof File)) {
      return new NextResponse('Invalid video payload.', { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const statusLog: string[] = [];
    const { dubbedVideoPath, tempDir } = await dubVideo(buffer, file.name, {
      targetLanguage,
      onStatus: (message) => {
        statusLog.push(message);
      }
    });

    const stream = fs.createReadStream(dubbedVideoPath);
    let cleaned = false;
    const cleanup = async () => {
      if (cleaned) {
        return;
      }
      cleaned = true;
      await cleanupWorkspace(tempDir);
    };

    const webStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => {
          const buffer = chunk instanceof Buffer ? chunk : Buffer.from(chunk);
          controller.enqueue(new Uint8Array(buffer));
        });
        stream.on('end', () => {
          controller.close();
        });
        stream.on('error', (error) => controller.error(error));
      }
    });

    stream.on('close', cleanup);
    stream.on('error', cleanup);

    const headers = new Headers({
      'Content-Type': 'video/mp4',
      'Content-Disposition': `attachment; filename="${sanitizeFilename(
        path.parse(file.name).name
      )}-dubbed.mp4"`,
      'X-Dubbing-Log': encodeURIComponent(statusLog.join('|'))
    });

    return new NextResponse(webStream, { headers });
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Error ? error.message : 'Unable to process dubbing request.';
    return new NextResponse(message, { status: 500 });
  } finally {
    // no-op: cleanup handled by stream lifecycle
  }
}

function sanitizeFilename(name: string) {
  return name.replace(/[^a-z0-9_\-]+/gi, '_').slice(0, 80) || 'video';
}
