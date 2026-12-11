import { shallowMount } from '@vue/test-utils';
import { nextTick, reactive } from 'vue';
import ConversationBox from '../ConversationBox.vue';

vi.mock('../MessagesView.vue', () => ({ default: {} }));
vi.mock('../ConversationHeader.vue', () => ({ default: {} }));

const panel = 'https://chat.levilaser.com/altegio-panel/';
const apps = [panel, panel + 'other'].map((url, index) => ({
  id: index + 1,
  title: 'Altegio',
  content: [{ type: 'frame', url }],
}));

function setup(id) {
  const sender = { id: 7, custom_attributes: { altegio_client_id: id } };
  const state = reactive({ chat: { id: 1, meta: { sender } }, contacts: {} });
  const wrapper = shallowMount(ConversationBox, {
    global: {
      mocks: {
        $store: {
          getters: {
            get getSelectedChat() {
              return state.chat;
            },
            'dashboardApps/getRecords': apps,
            'contacts/getContact': key => state.contacts[key] || {},
          },
          dispatch: vi.fn(),
        },
      },
      stubs: { WootTabs: true, WootTabsItem: true },
    },
  });
  const visible = () => wrapper.vm.dashboardApps.map(app => app.id);
  return { state, wrapper, visible };
}

describe('Altegio dashboard app visibility', () => {
  it.each([52, '52', ' 52 '])('shows the linked app for %s', id => {
    expect(setup(id).visible()).toEqual([1, 2]);
  });

  it.each([null, '', 0, true, ['52'], 'unknown'])(
    'hides only the configured panel for an invalid ID %j',
    id => {
      expect(setup(id).visible()).toEqual([2]);
    }
  );

  it('keeps another app selected when contact hydration shifts its index', async () => {
    const { state, wrapper, visible } = setup(null);
    wrapper.vm.onDashboardAppTabChange(1);
    state.contacts[7] = { custom_attributes: { altegio_client_id: 55 } };
    await nextTick();
    expect(visible()).toEqual([1, 2]);
    expect(wrapper.vm.activeIndex).toBe(2);
  });

  it('closes the selected panel when the canonical contact loses its link', async () => {
    const { state, wrapper, visible } = setup(52);
    wrapper.vm.onDashboardAppTabChange(1);
    state.contacts[7] = { custom_attributes: {} };
    await nextTick();
    expect(visible()).toEqual([2]);
    expect(wrapper.vm.activeIndex).toBe(0);
    state.contacts[7].custom_attributes.altegio_client_id = 52;
    await nextTick();
    expect(wrapper.vm.activeIndex).toBe(0);
  });

  it('resets selection and visibility when switching contacts', async () => {
    const { state, wrapper, visible } = setup(52);
    wrapper.vm.onDashboardAppTabChange(1);
    state.chat = { id: 2, meta: { sender: { id: 8 } } };
    await nextTick();
    expect(visible()).toEqual([2]);
    expect(wrapper.vm.activeIndex).toBe(0);
  });
});
