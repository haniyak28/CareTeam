import { today } from './time';

export const blankDraft = () => ({
  title: '', description: '', category: 'Other', date: today(), time: '10:00', by: true,
  assigneeId: null, personal: false, instructions: '', repeat: 'Does not repeat',
});
