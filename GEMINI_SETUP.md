# Gemini API Setup Guide

## Getting Your Gemini API Key

1. **Go to Google AI Studio**: Visit [https://aistudio.google.com/](https://aistudio.google.com/)

2. **Sign in**: Use your Google account to sign in

3. **Get API Key**: 
   - Click on "Get API Key" in the left sidebar
   - Click "Create API Key" 
   - Choose "Create API key in new project" or select an existing project
   - Copy the generated API key

4. **Enable Gemini API** (IMPORTANT):
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Select your project (or create a new one)
   - Go to "APIs & Services" > "Library"
   - Search for "Generative Language API"
   - Click on it and press "Enable"
   - Make sure billing is enabled for your project

5. **Update Environment File**: 
   - Open `src/environments/environment.ts`
   - Replace `'your-gemini-api-key-here'` with your actual API key
   - Example: `geminiApiKey: 'AIzaSyBxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'`

6. **Test Your API Key**:
   - Open `test-gemini-api.html` in your browser
   - Click "Test Gemini API" button
   - Check if the API connection works

## Benefits of Gemini over OpenAI

- **Better Rate Limits**: Gemini typically has more generous rate limits
- **Cost Effective**: Often cheaper than OpenAI for similar usage
- **Fast Responses**: Gemini 1.5 Flash is optimized for speed
- **Google Integration**: Better integration with Google services

## Testing the Integration

1. **Enable Debug Mode**: Click the 🐛 button in the GenAI assistant
2. **Check Connection**: The debug logs will show if Gemini connection is successful
3. **Run Tests**: Click "Run Tests" to test all query patterns
4. **Toggle Test Mode**: Use the "🧪 Test Mode" button to switch between real AI and hardcoded responses

## Troubleshooting

- **API Key Issues**: Make sure your API key is correctly set in the environment file
- **Rate Limiting**: If you hit rate limits, enable test mode to use hardcoded responses
- **Connection Errors**: Check the debug logs for detailed error information

## Features

- **Hybrid Approach**: Falls back to hardcoded responses if Gemini fails
- **Debug Logging**: All API calls and responses are logged
- **Test Mode**: Test functionality without making API calls
- **Rate Limit Handling**: Automatic retry with exponential backoff
