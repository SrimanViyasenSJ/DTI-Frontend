export const MOCK_BUILDING_CENTER = { lat: 12.9874, lng: 80.1148 };

export const generateClassroomData = () => {
    const rooms = [];
    const floors = [1, 2, 3];

    floors.forEach(floor => {
        for (let i = 1; i <= 10; i++) {
            const roomNum = i < 10 ? `0${i}` : `${i}`;
            const name = `A${floor}${roomNum}`;

            // Generate unique mock coordinates by offsetting from center
            // Each floor is 0.001 offset, each room is 0.0001 offset
            rooms.push({
                name,
                floor,
                lat: MOCK_BUILDING_CENTER.lat + (floor * 0.001) + (i * 0.0001),
                lng: MOCK_BUILDING_CENTER.lng + (floor * 0.001) + (i * 0.0001)
            });
        }
    });

    return rooms;
};

export const CLASSROOM_DATABASE = generateClassroomData();

export const getRoomData = (name) => {
    return CLASSROOM_DATABASE.find(r => r.name === name);
};
