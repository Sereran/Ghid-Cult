import fs from 'node:fs/promises'
import path from 'node:path'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

export default defineEventHandler(async (event) => {
    requireAdmin(event)

    // Read multipart form data
    const form = await readMultipartFormData(event)

    if (!form || form.length === 0) {
        throw createError({
            statusCode: 400,
            statusMessage: 'No file uploaded.',
        })
    }

    const file = form.find((item) => item.name === 'file')
    if (!file || !file.filename || !file.data) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Invalid file provided.',
        })
    }

    // Clean filename and make it unique
    const sanitizedName = file.filename.replace(/[^\w.-]/g, '_').toLowerCase()
    const fileNameWithTimestamp = `${Date.now()}-${sanitizedName}`

    const bucketName = process.env.BUCKET
    const endpoint = process.env.ENDPOINT

    // Local fallback when Railway Bucket is offline
    if (!bucketName || !endpoint) {
        const uploadDir = path.join(process.cwd(), 'public', 'uploads')
        await fs.mkdir(uploadDir, { recursive: true })
        await fs.writeFile(path.join(uploadDir, fileNameWithTimestamp), file.data)

        return {
            success: true,
            url: `/uploads/${fileNameWithTimestamp}`,
        }
    }

    const s3Client = new S3Client({
        endpoint,
        region: process.env.REGION || 'eu-west-1',
        credentials: {
            accessKeyId: process.env.ACCESS_KEY_ID || '',
            secretAccessKey: process.env.SECRET_ACCESS_KEY || '',
        },
        forcePathStyle: true,
    })

    const uniqueFilename = `uploads/${fileNameWithTimestamp}`

    // Upload binary data to Bucket
    await s3Client.send(
        new PutObjectCommand({
            Bucket: bucketName,
            Key: uniqueFilename,
            Body: file.data,
            ContentType: file.type || 'image/jpeg',
            ACL: 'public-read',
        })
    )

    return {
        success: true,
        url: `/api/images/${uniqueFilename}`,
    }
})