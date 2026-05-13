import { useState, useEffect } from 'react';

export const useGeoLocation = (enabled = true) => {
    const [location, setLocation] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!enabled) {
            setLocation(null);
            setError(null);
            return;
        }

        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser');
            return;
        }

        const handleSuccess = (position) => {
            const { latitude, longitude, altitude, accuracy } = position.coords;
            setLocation({
                lat: latitude,
                lng: longitude,
                altitude: altitude,
                accuracy,
                // GPS altitude is not a usable building floor value.
                floor: null
            });
            setError(null);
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
    }, [enabled]);

    return { location, error };
};
