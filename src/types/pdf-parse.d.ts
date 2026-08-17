declare module "pdf-parse/lib/pdf-parse.js" {
  interface PdfParseResult {
    text: string;
    numpages?: number;
    info?: Record<string, unknown>;
  }

  function pdfParse(data: Buffer | Uint8Array | ArrayBuffer): Promise<PdfParseResult>;

  export default pdfParse;
}