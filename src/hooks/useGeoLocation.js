import { useState, useEffect } from 'react';

export const useGeoLocation = () => {
    const [location, setLocation] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser');
            return;
        }

        const handleSuccess = (position) => {
            const { latitude, longitude, altitude } = position.coords;
            setLocation({
                lat: latitude,
                lng: longitude,
                floor: altitude || 0 // Using altitude as floor proxy, or 0 if null
            });
        };

        const handleError = (error) => {
            setError(error.message);
        };

        const id = navigator.geolocation.watchPosition(handleSuccess, handleError, {
            enableHighAccuracy: true,
            maximumAge: 1000,
            timeout: 5000
        });

        return () => navigator.geolocation.clearWatch(id);
    }, []);

    return { location, error };
};
