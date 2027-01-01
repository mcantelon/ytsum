# Youtube Ollama Summarizer

A CLI tool that fetches YouTube video transcripts and summarizes them using a local AI model via Ollama.

## Installation

### Via npm (Recommended)

Install the package globally to make it available as a CLI tool via `npx`:

```bash
npm install ytsummary
```

After installation, you can use it via `npx`:

```bash
npx ytsummary -p 3 https://www.youtube.com/watch?v=VIDEO_ID
```

### Development Installation

If you're developing or want to use it locally:

```bash
# Clone the repository
git clone <repository-url>
cd ytsummary

# Install dependencies
npm install
```

## Prerequisites

- **Node.js** (v16 or higher recommended)
- **Ollama** running locally on port 11434
- **Ollama model** installed (must be specified in config.yaml)

To install Ollama:

```bash
# Install Ollama (Linux)
curl -fsSL https://ollama.com/install.sh | sh
```

Then pull any model you want to use:

```bash
ollama pull SomeFancyModel
```

## Usage

### Basic Usage

```bash
# Get full transcript (no summary)
npx ytsummary <video-id-or-url>

# Summarize into specific number of paragraphs
npx ytsummary -p <num-paragraphs> <video-id-or-url>
```

### Examples

```bash
# Summarize into 3 paragraphs
npx ytsummary -p 3 https://www.youtube.com/watch?v=dQw4w9WgXcQ

# Using video ID directly
npx ytsummary -p 2 dQw4w9WgXcQ

# Get full transcript without summarization
npx ytsummary https://www.youtube.com/watch?v=abc123
```

### Options

| Option | Description |
|--------|-------------|
| `-p <num>` or `--paragraphs <num>` | Number of paragraphs to summarize the transcript into |
| `-v` or `--version` | Output the current version number |

### Configuration

The tool looks for configuration in the following order:

1. **`.ytsummary.yaml`** in your home directory (global config)
2. **`config.yaml`** in the tool's directory (local config)

Create a configuration file with the Ollama model (required):

```yaml
# CLI tool configuration
# Options specified here can be overridden by command-line arguments

# Model to use with Ollama API (required)
model: "SomeFancyModel"
```

**Important:** The `model` field is required. If not specified in either config file, the tool will exit with an error message.

#### Example: Global configuration via `.ytsummary.yaml`

Place a `.ytsummary.yaml` file in your home directory (`~/.ytsummary.yaml`) to set a default model:

```yaml
model: "SomeFancyModel"
```

This allows you to configure the tool once for your user account, and it will be used across all projects.

## Available Commands

- `npx ytsummary <video-id-or-url>` - Fetch full transcript
- `npx ytsummary -p <num> <video-id-or-url>` - Fetch and summarize transcript into `<num>` paragraphs
- `npx ytsummary -v` or `npx ytsummary --version` - Output the current version number

## Error Handling

The tool handles common errors gracefully:

- Invalid YouTube URLs/IDs
- Transcript not available (language restrictions)
- Ollama API connection issues
- Transcript too long (automatically trimmed to fit token limits)
- Missing model configuration (exits with helpful error message if neither `.ytsummary.yaml` nor `config.yaml` specify a model)

## How It Works

1. Extracts the video ID from the YouTube URL or uses the provided ID
2. Fetches the transcript using the `youtube-transcript` package
3. Sends the transcript to Ollama API for summarization
4. Returns the summarized content formatted as paragraphs

## License

MIT
