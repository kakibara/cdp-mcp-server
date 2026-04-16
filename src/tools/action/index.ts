import type { ToolResponse } from '../../types.js';
import * as sendMessage from './send-message.js';
import * as replyThread from './reply-thread.js';
import * as sendDm from './send-dm.js';
import * as scheduleMessage from './schedule-message.js';
import * as editMessage from './edit-message.js';
import * as deleteMessage from './delete-message.js';
import * as addReaction from './add-reaction.js';
import * as removeReaction from './remove-reaction.js';
import * as saveItem from './save-item.js';
import * as unsaveItem from './unsave-item.js';
import * as setReminder from './set-reminder.js';
import * as listReminders from './list-reminders.js';
import * as deleteReminder from './delete-reminder.js';
import * as joinChannel from './join-channel.js';
import * as leaveChannel from './leave-channel.js';
import * as setStatus from './set-status.js';
import * as clearStatus from './clear-status.js';
import * as setPresence from './set-presence.js';
import * as uploadFile from './upload-file.js';
import * as muteChannel from './mute-channel.js';
import * as unmuteChannel from './unmute-channel.js';
import * as setNotification from './set-notification.js';
import * as pinMessage from './pin-message.js';
import * as unpinMessage from './unpin-message.js';

export const definitions = [
  {
    name: 'slack_action_send_message',
    description: 'Post a message to a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID to post to' },
        text: { type: 'string', description: 'Message text to send' },
      },
      required: ['channel', 'text'],
    },
  },
  {
    name: 'slack_action_reply_thread',
    description: 'Reply to a thread in a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        threadTs: { type: 'string', description: 'Timestamp of the parent message (thread)' },
        text: { type: 'string', description: 'Reply text to send' },
      },
      required: ['channel', 'threadTs', 'text'],
    },
  },
  {
    name: 'slack_action_send_dm',
    description: 'Send a direct message to a user',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username or user ID to send DM to' },
        text: { type: 'string', description: 'Message text to send' },
      },
      required: ['user', 'text'],
    },
  },
  {
    name: 'slack_action_schedule_message',
    description: 'Schedule a message to be sent later',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        text: { type: 'string', description: 'Message text to schedule' },
        scheduledTime: { type: 'string', description: 'When to send (e.g., "tomorrow at 9am", "in 2 hours")' },
      },
      required: ['channel', 'text', 'scheduledTime'],
    },
  },
  {
    name: 'slack_action_edit_message',
    description: 'Edit your own message',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        messageTs: { type: 'string', description: 'Timestamp of the message to edit' },
        newText: { type: 'string', description: 'New message text' },
      },
      required: ['channel', 'messageTs', 'newText'],
    },
  },
  {
    name: 'slack_action_delete_message',
    description: 'Delete your own message',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        messageTs: { type: 'string', description: 'Timestamp of the message to delete' },
      },
      required: ['channel', 'messageTs'],
    },
  },
  {
    name: 'slack_action_add_reaction',
    description: 'Add a reaction emoji to a message',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        messageTs: { type: 'string', description: 'Timestamp of the message' },
        reaction: { type: 'string', description: 'Emoji name (e.g., "thumbsup", "+1")' },
      },
      required: ['channel', 'messageTs', 'reaction'],
    },
  },
  {
    name: 'slack_action_remove_reaction',
    description: 'Remove a reaction emoji from a message',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        messageTs: { type: 'string', description: 'Timestamp of the message' },
        reaction: { type: 'string', description: 'Emoji name to remove (e.g., "thumbsup")' },
      },
      required: ['channel', 'messageTs', 'reaction'],
    },
  },
  {
    name: 'slack_action_save_item',
    description: 'Save a message to saved items',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        messageTs: { type: 'string', description: 'Timestamp of the message to save' },
      },
      required: ['channel', 'messageTs'],
    },
  },
  {
    name: 'slack_action_unsave_item',
    description: 'Remove a message from saved items',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        messageTs: { type: 'string', description: 'Timestamp of the message to unsave' },
      },
      required: ['channel', 'messageTs'],
    },
  },
  {
    name: 'slack_action_set_reminder',
    description: 'Set a reminder',
    inputSchema: {
      type: 'object' as const,
      properties: {
        text: { type: 'string', description: 'Reminder text' },
        time: { type: 'string', description: 'When to remind (e.g., "tomorrow at 9am", "in 30 minutes")' },
      },
      required: ['text', 'time'],
    },
  },
  {
    name: 'slack_action_list_reminders',
    description: 'List all active reminders',
    inputSchema: {
      type: 'object' as const,
      properties: {},
    },
  },
  {
    name: 'slack_action_delete_reminder',
    description: 'Delete a reminder by ID',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reminderId: { type: 'string', description: 'ID of the reminder to delete' },
      },
      required: ['reminderId'],
    },
  },
  {
    name: 'slack_action_join_channel',
    description: 'Join a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID to join' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_action_leave_channel',
    description: 'Leave a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID to leave' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_action_set_status',
    description: 'Set custom status with text and emoji',
    inputSchema: {
      type: 'object' as const,
      properties: {
        statusText: { type: 'string', description: 'Status text to display' },
        statusEmoji: { type: 'string', description: 'Status emoji (e.g., ":house_with_garden:")' },
        expiration: { type: 'number', description: 'Unix timestamp for status expiration (0 for no expiration)' },
      },
      required: ['statusText'],
    },
  },
  {
    name: 'slack_action_clear_status',
    description: 'Clear custom status',
    inputSchema: {
      type: 'object' as const,
      properties: {},
    },
  },
  {
    name: 'slack_action_set_presence',
    description: 'Set user presence (auto or away)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        presence: { type: 'string', description: 'Presence state: "auto" or "away"' },
      },
      required: ['presence'],
    },
  },
  {
    name: 'slack_action_upload_file',
    description: 'Upload a file to a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID to upload to' },
        filePath: { type: 'string', description: 'Local file path to upload' },
      },
      required: ['channel', 'filePath'],
    },
  },
  {
    name: 'slack_action_mute_channel',
    description: 'Mute a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID to mute' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_action_unmute_channel',
    description: 'Unmute a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID to unmute' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_action_set_notification',
    description: 'Set notification preferences for a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        level: { type: 'string', description: 'Notification level: "all", "mentions", "none"' },
      },
      required: ['channel', 'level'],
    },
  },
  {
    name: 'slack_action_pin_message',
    description: 'Pin a message in a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        messageTs: { type: 'string', description: 'Timestamp of the message to pin' },
      },
      required: ['channel', 'messageTs'],
    },
  },
  {
    name: 'slack_action_unpin_message',
    description: 'Unpin a message in a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        messageTs: { type: 'string', description: 'Timestamp of the message to unpin' },
      },
      required: ['channel', 'messageTs'],
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_action_send_message: sendMessage.execute,
  slack_action_reply_thread: replyThread.execute,
  slack_action_send_dm: sendDm.execute,
  slack_action_schedule_message: scheduleMessage.execute,
  slack_action_edit_message: editMessage.execute,
  slack_action_delete_message: deleteMessage.execute,
  slack_action_add_reaction: addReaction.execute,
  slack_action_remove_reaction: removeReaction.execute,
  slack_action_save_item: saveItem.execute,
  slack_action_unsave_item: unsaveItem.execute,
  slack_action_set_reminder: setReminder.execute,
  slack_action_list_reminders: listReminders.execute,
  slack_action_delete_reminder: deleteReminder.execute,
  slack_action_join_channel: joinChannel.execute,
  slack_action_leave_channel: leaveChannel.execute,
  slack_action_set_status: setStatus.execute,
  slack_action_clear_status: clearStatus.execute,
  slack_action_set_presence: setPresence.execute,
  slack_action_upload_file: uploadFile.execute,
  slack_action_mute_channel: muteChannel.execute,
  slack_action_unmute_channel: unmuteChannel.execute,
  slack_action_set_notification: setNotification.execute,
  slack_action_pin_message: pinMessage.execute,
  slack_action_unpin_message: unpinMessage.execute,
};
