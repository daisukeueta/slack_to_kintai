import type { SlackMessage, MessageData, MessageFilters } from '../types';
import { SlackClient } from '../clients/slackClient';

export class MessageService {
  private slackClient: SlackClient;

  constructor(slackApiToken: string) {
    this.slackClient = new SlackClient(slackApiToken);
  }

  async getUserMessages(filters: MessageFilters): Promise<MessageData[]> {
    const allMessages = await this.slackClient.fetchAllMessages(
      filters.channelId,
      filters.oldest,
      filters.latest
    );

    const userMessages = this.filterUserMessages(allMessages, filters.userIds);
    return this.transformMessages(userMessages);
  }

  private filterUserMessages(messages: SlackMessage[], userIds: string[]): SlackMessage[] {
    return messages.filter(message => 
      userIds.includes(message.user) && 
      message.type === 'message'
    );
  }

  private transformMessages(messages: SlackMessage[]): MessageData[] {
    return messages.map(message => {
      const timestamp = parseFloat(message.ts);
      const date = new Date(timestamp * 1000);
      
      return {
        timestamp: message.ts,
        date: this.formatDate(date),
        text: message.text || '',
        userId: message.user,
      };
    }).sort((a, b) => parseFloat(a.timestamp) - parseFloat(b.timestamp));
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
  }
}