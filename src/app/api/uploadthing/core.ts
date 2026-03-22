import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '@/lib/jwt-config';

const f = createUploadthing();

// FileRouter for your app, can contain multiple FileRoutes
export const ourFileRouter = {
  // Image uploader for items
  itemImage: f({ image: { maxFileSize: "4MB", maxFileCount: 6 } })
    .middleware(async ({ req }) => {
      // Get the authorization header
      const authHeader = req.headers.get('authorization');

      if (authHeader) {
        const token = authHeader.replace('Bearer ', '');
        try {
          const decoded = jwt.verify(token, JWT_SECRET) as any;
          return { userId: decoded.userId };
        } catch (error) {
          throw new UploadThingError("Invalid token");
        }
      }

      // Check cookies as fallback
      const cookieHeader = req.headers.get('cookie');
      if (cookieHeader) {
        const cookies = Object.fromEntries(
          cookieHeader.split('; ').map(c => c.split('='))
        );
        const token = cookies.token;

        if (token) {
          try {
            const decoded = jwt.verify(token, JWT_SECRET) as any;
            return { userId: decoded.userId };
          } catch (error) {
            throw new UploadThingError("Invalid token");
          }
        }
      }

      // No valid authentication found - reject the upload
      throw new UploadThingError("Authentication required");
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Return file data to be used on the client
      return { uploadedBy: metadata.userId };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
