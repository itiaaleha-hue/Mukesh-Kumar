import { RepairJob, RepairStatus, SaleRecord, InventoryItem, Customer, ExpenseRecord, OutsideDispatch } from './index';

export type AssistantActionType =
  | 'NONE'
  | 'NAVIGATE'
  | 'SEARCH'
  | 'PRINT_INVOICE'
  | 'PROPOSE_CREATE_REPAIR'
  | 'PROPOSE_CREATE_SALE'
  | 'PROPOSE_CREATE_EXPENSE'
  | 'PROPOSE_UPDATE_STATUS'
  | 'PROPOSE_TECH_RETURN';

export interface AssistantConfirmationProposal {
  actionType: AssistantActionType;
  title: string;
  summary: string;
  payload: any;
  status: 'pending' | 'confirmed' | 'cancelled' | 'executed';
  resultId?: string;
  resultMessage?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  timestamp: string;
  text: string;
  speechText?: string;
  language?: 'hi' | 'hinglish' | 'en';
  proposal?: AssistantConfirmationProposal;
  quickActions?: Array<{ label: string; command: string }>;
  dataSummary?: {
    type: 'outside_tech' | 'stock' | 'report' | 'balance' | 'repair' | 'customer';
    title: string;
    items: Array<{ label: string; value: string | number; badge?: string; badgeColor?: string }>;
  };
}

export interface VoiceAssistantResponse {
  speechText: string;
  displayMarkdown?: string;
  action: {
    type: AssistantActionType;
    targetTab?: string;
    targetId?: string;
    searchQuery?: string;
    requiresConfirmation?: boolean;
    confirmationTitle?: string;
    confirmationSummary?: string;
    payload?: any;
  };
  dataSummary?: AssistantMessage['dataSummary'];
  suggestions?: string[];
}
