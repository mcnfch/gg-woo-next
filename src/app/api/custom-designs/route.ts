import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DESIGNS_FILE = path.join(DATA_DIR, 'custom-designs.json');

interface CustomDesignRequest {
  id: string;
  type: 'remix' | 'upload' | 'full-custom';
  creative: {
    designUrl?: string;
    uploadedImage?: string;
    vision?: string;
  };
  productType: string;
  contact: {
    name: string;
    email: string;
    phone?: string;
  };
  submittedAt: string;
  status: 'pending' | 'in-progress' | 'completed';
}

async function ensureDataDir() {
  try {
    await fs.access(DATA_DIR);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
  }
}

async function ensureUploadsDir() {
  try {
    await fs.access(UPLOADS_DIR);
  } catch {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
  }
}

async function readDesigns(): Promise<CustomDesignRequest[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DESIGNS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function writeDesigns(designs: CustomDesignRequest[]) {
  await ensureDataDir();
  await fs.writeFile(DESIGNS_FILE, JSON.stringify(designs, null, 2));
}

async function saveUploadedImage(base64Data: string, designId: string): Promise<string | null> {
  try {
    await ensureUploadsDir();
    
    const matches = base64Data.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!matches) return null;
    
    const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
    const imageData = matches[2];
    const filename = `${designId}.${ext}`;
    const filepath = path.join(UPLOADS_DIR, filename);
    
    await fs.writeFile(filepath, Buffer.from(imageData, 'base64'));
    
    return filename;
  } catch (error) {
    console.error('Error saving image:', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { type, creative, productType, contact } = body;

    // Validate required fields
    if (!type || !productType || !contact?.name || !contact?.email) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate type
    if (!['remix', 'upload', 'full-custom'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid design type' },
        { status: 400 }
      );
    }

    const designId = `cd_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Handle image upload - save as file instead of storing base64
    let uploadedImageRef = creative?.uploadedImage;
    if (uploadedImageRef && uploadedImageRef.startsWith('data:image/')) {
      const savedFilename = await saveUploadedImage(uploadedImageRef, designId);
      uploadedImageRef = savedFilename ? `uploads/${savedFilename}` : undefined;
    }

    const newDesign: CustomDesignRequest = {
      id: designId,
      type,
      creative: {
        designUrl: creative?.designUrl,
        uploadedImage: uploadedImageRef,
        vision: creative?.vision,
      },
      productType,
      contact: {
        name: contact.name,
        email: contact.email,
        phone: contact.phone || undefined,
      },
      submittedAt: new Date().toISOString(),
      status: 'pending',
    };

    const designs = await readDesigns();
    designs.push(newDesign);
    await writeDesigns(designs);

    return NextResponse.json({
      success: true,
      id: newDesign.id,
      message: 'Your custom design request has been submitted!',
    });
  } catch (error) {
    console.error('Error saving custom design:', error);
    return NextResponse.json(
      { error: 'Failed to save design request' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const designs = await readDesigns();
    return NextResponse.json({ designs });
  } catch (error) {
    console.error('Error reading designs:', error);
    return NextResponse.json(
      { error: 'Failed to read designs' },
      { status: 500 }
    );
  }
}
