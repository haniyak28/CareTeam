import { today } from './time';

export const blankDraft = () => ({
  title: '', description: '', category: 'Other', date: today(), timing: 'due', time: '10:00', dueTime: null, by: true,
  assigneeId: null, personal: false, instructions: '', repeat: 'Does not repeat',
});
