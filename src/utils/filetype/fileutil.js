export function getFileType(mimeType) {
    console.log("mimeType",mimeType)
    const fileTypes = {
        excel: [
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ],
        word: [
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ],
        powerpoint: [
            'application/vnd.ms-powerpoint',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        ],
        pdf: ['application/pdf'],
        text: ['text/plain', 'text/csv', 'text/html'],
        image: [
            'image/jpeg', 'image/png', 'image/gif', 'image/svg+xml', 'image/webp', 'image/bmp', 'image/tiff'
        ],
        video: ['video/mp4', 'video/webm', 'video/ogg', 'video/x-msvideo', 'video/mpeg'],
        audio: ['audio/mpeg', 'audio/aac', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/flac'],
        archive: ['application/zip', 'application/gzip', 'application/x-tar', 'application/x-rar-compressed', 'application/x-7z-compressed'],
        script: ['text/javascript','application/javascript'],
        stylesheet: ['text/css'],
        json: ['application/json'],
        xml: ['application/xml'],
        font: ['font/ttf', 'font/otf', 'font/woff', 'font/woff2'],
    };
    // console.log("------------", fileTypes.video ? true : false)
    if (fileTypes.excel.includes(mimeType)) {
        return 'Excel';
    } else if (fileTypes.word.includes(mimeType)) {
        return 'Word';
    } else if (fileTypes.powerpoint.includes(mimeType)) {
        return 'PowerPoint';
    } else if (fileTypes.pdf.includes(mimeType)) {
        return 'PDF';
    } else if (fileTypes.text.includes(mimeType)) {
        return 'Text';
    } else if (fileTypes.image.includes(mimeType)) {
        return `Image`
    } else if (fileTypes.video.includes(mimeType)) {
        return `Video`
    } else if (fileTypes.audio.includes(mimeType)) {
        return `Audio`
    } else if (fileTypes.archive.includes(mimeType)) {
        return `Archive`
    } else if (fileTypes.script.includes(mimeType)) {
        return 'Script';
    } else if (fileTypes.stylesheet.includes(mimeType)) {
        return 'Stylesheet';
    } else if (fileTypes.json.includes(mimeType)) {
        return 'JSON';
    } else if (fileTypes.xml.includes(mimeType)) {
        return 'XML';
    } else if (fileTypes.font.includes(mimeType)) {
        return 'Font';
    } else {
        return 'Unknown';
    }

}

export function testGetFileType() {
    // 示例用法
    const mimeTypeExamples = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/pdf',
        'text/plain',
        'image/jpeg',
        'image/png',
        'video/mp4',
        'audio/mpeg',
        'application/zip',
        'application/javascript',
        'text/css',
        'application/json',
        'application/xml',
        'font/ttf'
    ];

    mimeTypeExamples.forEach(mimeType => {
        const fileType = getFileType(mimeType);
        console.log(`MIME Type: ${mimeType}, File Type: ${fileType}`);
    });
}