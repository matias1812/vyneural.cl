import { getAccessToken, request } from './client.js';

export function friendSubject(token = getAccessToken()) {
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || null; }
  catch { return null; }
}

function social(path = '', options = {}, subject = friendSubject()) {
  if (!subject) return Promise.reject(new Error('No authenticated account'));
  return request('/api/v1/friends' + path, { ...options, expectedSubject: subject });
}
export const listFriends = subject => social('', {}, subject);
export const sendFriendRequest = (handle, subject) => social('/requests', { method: 'POST', body: { handle } }, subject);
export const acceptFriend = (id, subject) => social('/' + encodeURIComponent(id) + '/accept', { method: 'POST' }, subject);
export const removeFriend = (id, subject) => social('/' + encodeURIComponent(id), { method: 'DELETE' }, subject);
export const blockFriend = (handle, subject) => social('/blocks', { method: 'POST', body: { handle } }, subject);
export const unblockFriend = (id, subject) => social('/blocks/' + encodeURIComponent(id), { method: 'DELETE' }, subject);
