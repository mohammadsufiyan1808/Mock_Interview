import { NextResponse } from 'next/server';

/**
 * This route is a stub.
 * Resume parsing is handled by the Express backend at POST /api/resume/upload
 * Please send resume files directly to: http://localhost:5001/api/resume/upload
 */
export async function POST() {
  return NextResponse.json(
    { error: 'Resume parsing is handled by the backend. Send files to http://localhost:5001/api/resume/upload' },
    { status: 501 }
  );
}
