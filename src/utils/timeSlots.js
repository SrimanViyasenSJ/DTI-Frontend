export const TIME_SLOTS = [
    { start: '08:00', end: '08:50', label: 'Period 1' },
    { start: '09:00', end: '09:50', label: 'Period 2' },
    { start: '10:00', end: '10:50', label: 'Period 3' },
    { start: '11:00', end: '11:50', label: 'Period 4' },
    { start: '12:00', end: '12:50', label: 'Period 5' },
    { start: '13:00', end: '13:50', label: 'Period 6' },
    { start: '14:00', end: '14:50', label: 'Period 7' },
    { start: '15:00', end: '15:50', label: 'Period 8' },
];

export const getSlotEndTime = (slotLabel) => {
    const slot = TIME_SLOTS.find(s => s.label === slotLabel);
    if (!slot) return null;

    const [hours, minutes] = slot.end.split(':').map(Number);
    const now = new Date();
    const endTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);

    return endTime;
};

export const getSuggestedSlot = () => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const currentTimeStr = `${currentHour.toString().padStart(2, '0')}:${currentMin.toString().padStart(2, '0')}`;

    // Find the first slot that ends AFTER now
    const currentSlot = TIME_SLOTS.find(slot => slot.end > currentTimeStr);
    return currentSlot || TIME_SLOTS[0];
};
