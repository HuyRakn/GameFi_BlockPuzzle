import { getBackendUrl } from '../utils/getCluster';

export interface UserProfile {
    address: string;
    highScores: {
        classic: number;
        survival: number;
    };
}

export async function getUserProfile(address: string): Promise<UserProfile> {
    const url = `${getBackendUrl()}/api/user/${address}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error('Failed to fetch user profile');
    }
    return response.json();
}

export async function updateHighScore(address: string, mode: 'CLASSIC' | 'SURVIVAL', score: number): Promise<UserProfile> {
    const response = await fetch(`${getBackendUrl()}/api/user/score`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            address,
            mode,
            score,
        }),
    });

    if (!response.ok) {
        throw new Error('Failed to update high score');
    }

    return response.json();
}
