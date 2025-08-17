import { WebClient } from '@slack/web-api';
import type { SlackMessage, SlackApiResponse } from '../types';

export class SlackClient {
  private client: WebClient;
  private maxRetries = 3;
  private retryDelay = 1000;

  constructor(token: string) {
    this.client = new WebClient(token);
  }

  async fetchMessages(
    channelId: string,
    oldest: number,
    latest: number,
    cursor?: string
  ): Promise<SlackApiResponse> {
    let attempt = 0;
    let lastError: Error | undefined;

    while (attempt < this.maxRetries) {
      try {
        const response = await this.client.conversations.history({
          channel: channelId,
          limit: 1000,
          latest: latest.toString(),
          oldest: oldest.toString(),
          cursor,
        });

        return {
          ok: response.ok ?? false,
          messages: response.messages as SlackMessage[],
          has_more: response.has_more,
          response_metadata: response.response_metadata,
          error: response.error,
        };
      } catch (error) {
        lastError = error as Error;
        attempt++;

        if (this.isRetryableError(error)) {
          const delay = this.retryDelay * Math.pow(2, attempt - 1);
          console.warn(`Retrying after ${delay}ms (attempt ${attempt}/${this.maxRetries})`);
          await this.sleep(delay);
        } else {
          this.handleApiError(error);
          throw error;
        }
      }
    }

    throw lastError || new Error('Max retries exceeded');
  }

  async fetchAllMessages(
    channelId: string,
    oldest: number,
    latest: number
  ): Promise<SlackMessage[]> {
    const allMessages: SlackMessage[] = [];
    let cursor: string | undefined;
    let hasMore = true;

    while (hasMore) {
      const response = await this.fetchMessages(channelId, oldest, latest, cursor);

      if (!response.ok) {
        const error = new Error(`Slack API error: ${response.error}`);
        (error as any).code = response.error;
        this.handleApiError(error);
        throw error;
      }

      if (response.messages) {
        allMessages.push(...response.messages);
      }

      hasMore = response.has_more ?? false;
      cursor = response.response_metadata?.next_cursor;

      if (hasMore && cursor) {
        await this.sleep(100);
      }
    }

    return allMessages;
  }

  private isRetryableError(error: unknown): boolean {
    if (error && typeof error === 'object' && 'code' in error) {
      const code = (error as any).code;
      return code === 'ETIMEDOUT' || 
             code === 'ECONNRESET' || 
             code === 'rate_limited' ||
             code === 'service_unavailable';
    }
    return false;
  }

  private handleApiError(error: unknown): void {
    if (error && typeof error === 'object' && 'data' in error) {
      const data = (error as any).data;
      
      if (data?.error === 'missing_scope' && data?.needed) {
        console.error(`\n❌ Missing required Slack API scope(s): ${data.needed}`);
        console.error('Please add the following scope(s) to your Slack app:');
        console.error(`  - ${data.needed}`);
        console.error('\nTo add scopes:');
        console.error('1. Go to https://api.slack.com/apps');
        console.error('2. Select your app');
        console.error('3. Navigate to "OAuth & Permissions"');
        console.error('4. Add the required scope(s) under "Bot Token Scopes"');
        console.error('5. Reinstall the app to your workspace\n');
      } else if (data?.error === 'invalid_auth') {
        console.error('\n❌ Invalid authentication token');
        console.error('Please check that your SLACK_API_TOKEN is correct\n');
      } else if (data?.error === 'account_inactive') {
        console.error('\n❌ The Slack account is inactive');
      } else if (data?.error === 'token_revoked') {
        console.error('\n❌ The Slack token has been revoked');
        console.error('Please generate a new token from your Slack app settings\n');
      } else if (data?.error === 'not_in_channel') {
        console.error('\n❌ The bot is not a member of the specified channel');
        console.error('Please invite the bot to the channel first\n');
      } else if (data?.error === 'channel_not_found') {
        console.error('\n❌ The specified channel was not found');
        console.error('Please check the SLACK_CHANNEL_ID is correct\n');
      }
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}