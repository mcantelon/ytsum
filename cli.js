#!/usr/bin/env node

const { fetchTranscript } = require('youtube-transcript');
const http = require('http');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const args = process.argv.slice(2);

// Check for -v/--version flag first
const version = require('./package.json').version;
if (args.includes('-v') || args.includes('--version')) {
  console.log(version);
  process.exit(0);
}

// Load config from .ytsummary.yaml in home directory or fallback to config.yaml in tool directory
function loadConfig() {
  // First, try .ytsummary.yaml in home directory
  const homeConfigPath = path.join(process.env.HOME || process.env.HOMEPATH || process.env.USERPROFILE, '.ytsummary.yaml');
  let yamlContent;

  try {
    yamlContent = fs.readFileSync(homeConfigPath, 'utf8');
  } catch (err) {
    // If .ytsummary.yaml doesn't exist, try config.yaml in tool directory
    const toolConfigPath = path.join(__dirname, 'config.yaml');
    try {
      yamlContent = fs.readFileSync(toolConfigPath, 'utf8');
    } catch (toolErr) {
      // If neither file exists, return empty object
      return {};
    }
  }

  const config = yaml.load(yamlContent);
  return config || {};
}

async function main() {
  const options = { paragraphs: 0 };
  let videoIdOrUrl = null;

  // Load config
  const config = loadConfig();

  // Validate that model is specified in config
  if (!config || !config.model) {
    console.error('Error: No model specified in configuration');
    console.error('Please create a .ytsummary.yaml file in your home directory or config.yaml in the tool directory.');
    console.error('Example config file (.ytsummary.yaml in ~):');
    console.error('  model: "Qwen3-Coder:latest"');
    process.exit(1);
  }

  // Define summarizeWithOllama after config is loaded so it can use config
  async function summarizeWithOllama(text, paragraphs) {
    // Trim text if too long (Ollama has token limits)
    const MAX_TEXT_LENGTH = 50000;
    const trimmedText = text.length > MAX_TEXT_LENGTH 
      ? text.substring(0, MAX_TEXT_LENGTH)
      : text;

    const prompt = `Summarize the following transcript into ${paragraphs} paragraphs. Each paragraph should focus on a distinct topic or section. Return ONLY the paragraphs, separated by blank lines with no numbering or additional commentary:

${trimmedText}`;

    const postData = {
      model: config.model,
      prompt: prompt,
      stream: false
    };

    return new Promise((resolve, reject) => {
      const req = http.request({
        hostname: 'localhost',
        port: 11434,
        path: '/api/generate',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(JSON.stringify(postData))
        }
      }, (res) => {
        let rawData = '';
        res.on('data', chunk => {
          rawData += chunk;
        });
        res.on('end', () => {
          try {
            const response = JSON.parse(rawData);
            // Remove paragraph numbering (1. , 2. , etc.) if present
            let text = response.response.trim();
            text = text.replace(/^(\d+)\.\s+/gm, ''); // Remove "1. " style numbering
            text = text.replace(/^\s*\d+\s*/gm, '');   // Remove "1 " style numbering
            resolve(text);
          } catch (e) {
            reject(new Error('Failed to parse Ollama response'));
          }
        });
      });

      req.on('error', (error) => {
        reject(new Error('Ollama API connection failed'));
      });

      req.write(JSON.stringify(postData));
      req.end();
    });
  }

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-p' || args[i] === '--paragraphs') {
      const nextArg = args[i + 1];
      if (nextArg && !isNaN(nextArg)) {
        options.paragraphs = parseInt(nextArg, 10);
        i++; // Skip the next argument
      }
    } else if (!args[i].startsWith('-')) {
      videoIdOrUrl = args[i];
    }
  }

  if (!videoIdOrUrl) {
    console.error('Usage: node cli.js [-p <paragraphs>] <video-id-or-url>');
    console.error('Example: node cli.js -p 3 https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    process.exit(1);
  }

  try {
    console.log(`Fetching transcript for: ${videoIdOrUrl}`);
    const transcript = await fetchTranscript(videoIdOrUrl, { lang: 'en' });
    
    // Compile transcript into a single string
    const compiledTranscript = transcript
      .map(segment => segment.text)
      .join(' ');

    console.log(`Transcript fetched: ${compiledTranscript.length} characters, ${transcript.length} segments`);

    if (options.paragraphs > 0) {
      console.log(`Summarizing into ${options.paragraphs} paragraph(s)...`);
      console.log();
      // Use Ollama for intelligent summarization
      const summary = await summarizeWithOllama(compiledTranscript, options.paragraphs);
      // Split by blank lines and adjust to requested paragraph count
      const paragraphs = summary.split(/\n\s*\n/).filter(p => p.trim());
      const adjustedParagraphs = paragraphs.slice(0, options.paragraphs);
      console.log(adjustedParagraphs.join('\n\n'));
    } else {
      console.log(compiledTranscript);
    }
    
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

// Call main and handle uncaught errors
main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
