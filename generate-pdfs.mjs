import { mdToPdf } from "md-to-pdf"
import { readFileSync } from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const files = [
  { input: "README.md", output: "README.pdf", title: "MessageFlow — Project README" },
  { input: "README_SECURITY.md", output: "README_SECURITY.pdf", title: "Security Audit Report" },
  { input: "README_NEW_FEATURES.md", output: "README_NEW_FEATURES.pdf", title: "New Features Roadmap" },
]

const cssStyles = `
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 13px;
    line-height: 1.7;
    color: #1a1a1a;
    max-width: 900px;
    margin: 0 auto;
    padding: 20px;
  }
  h1 {
    font-size: 26px;
    font-weight: 700;
    color: #0f172a;
    border-bottom: 3px solid #7c3aed;
    padding-bottom: 10px;
    margin-top: 0;
  }
  h2 {
    font-size: 20px;
    font-weight: 600;
    color: #1e293b;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 6px;
    margin-top: 32px;
  }
  h3 {
    font-size: 16px;
    font-weight: 600;
    color: #334155;
    margin-top: 24px;
    padding: 6px 12px;
    background: #f8fafc;
    border-left: 4px solid #7c3aed;
    border-radius: 0 4px 4px 0;
  }
  h4 {
    font-size: 14px;
    font-weight: 600;
    color: #475569;
    margin-top: 18px;
  }
  code {
    font-family: 'Fira Code', 'Courier New', monospace;
    font-size: 11.5px;
    background: #f1f5f9;
    padding: 2px 6px;
    border-radius: 4px;
    color: #dc2626;
    border: 1px solid #e2e8f0;
  }
  pre {
    background: #0f172a;
    color: #e2e8f0;
    padding: 16px 20px;
    border-radius: 8px;
    overflow-x: auto;
    font-size: 11px;
    line-height: 1.6;
    margin: 12px 0;
    border: 1px solid #1e293b;
  }
  pre code {
    background: none;
    color: #e2e8f0;
    padding: 0;
    border: none;
    font-size: 11px;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    margin: 16px 0;
    font-size: 12px;
  }
  th {
    background: #7c3aed;
    color: white;
    padding: 8px 12px;
    text-align: left;
    font-weight: 600;
  }
  td {
    padding: 7px 12px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: top;
  }
  tr:nth-child(even) td {
    background: #f8fafc;
  }
  blockquote {
    border-left: 4px solid #7c3aed;
    margin: 12px 0;
    padding: 8px 16px;
    background: #faf5ff;
    color: #4c1d95;
    border-radius: 0 6px 6px 0;
    font-style: italic;
  }
  hr {
    border: none;
    border-top: 2px solid #e2e8f0;
    margin: 28px 0;
  }
  ul, ol {
    padding-left: 22px;
  }
  li {
    margin: 4px 0;
  }
  strong {
    color: #0f172a;
    font-weight: 600;
  }
  a {
    color: #7c3aed;
    text-decoration: none;
  }
  .page-break {
    page-break-after: always;
  }
  @media print {
    body { padding: 0; }
    pre { white-space: pre-wrap; word-wrap: break-word; }
  }
`

;(async () => {
  for (const file of files) {
    const inputPath = path.join(__dirname, file.input)
    const outputPath = path.join(__dirname, file.output)

    console.log(`Generating ${file.output}...`)

    try {
      const content = readFileSync(inputPath, "utf8")

      const pdf = await mdToPdf(
        { content },
        {
          dest: outputPath,
          pdf_options: {
            format: "A4",
            margin: {
              top: "20mm",
              bottom: "20mm",
              left: "18mm",
              right: "18mm",
            },
            printBackground: true,
            displayHeaderFooter: true,
            headerTemplate: `
              <div style="font-size:9px;color:#94a3b8;width:100%;text-align:center;font-family:sans-serif;">
                ${file.title}
              </div>
            `,
            footerTemplate: `
              <div style="font-size:9px;color:#94a3b8;width:100%;text-align:center;font-family:sans-serif;">
                <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
                &nbsp;|&nbsp; MessageFlow &nbsp;|&nbsp; June 2026
              </div>
            `,
          },
          css: cssStyles,
          launch_options: {
            args: ["--no-sandbox", "--disable-setuid-sandbox"],
          },
        }
      )

      if (pdf.filename) {
        console.log(`  ✓ Saved: ${pdf.filename}`)
      }
    } catch (err) {
      console.error(`  ✗ Failed to generate ${file.output}:`, err.message)
    }
  }

  console.log("\nAll PDFs generated.")
})()
