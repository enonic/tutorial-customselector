import {beforeEach, describe, expect, it, jest} from '@jest/globals';

interface Project {
  id: string;
  displayName?: string;
  publicRead: boolean;
  siteConfig?: {applicationKey: string}[];
}

interface Content {
  name: string;
  data: Record<string, string>;
}

interface Context {
  principals?: string[];
  repository?: string;
  branch?: string;
}

const applicationKey = 'com.example.tutorial.customselector';
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

function fixtureApp(project: Project | null = null, content: Content | null = null) {
  const state = {project, content, projectsCreated: 0, itemsCreated: 0};
  let context: Context = {};
  jest.doMock('/lib/xp/context', () => ({
    run(params: Context, callback: () => unknown) {
      const previous = context;
      context = {...context, ...params};
      try { return callback(); } finally { context = previous; }
    },
  }), {virtual: true});
  jest.doMock('/lib/xp/project', () => ({
    get() {
      expect(context.principals).toContain('role:system.admin');
      return state.project;
    },
    create(params: Project) {
      state.projectsCreated++;
      state.project = copy(params);
      return state.project;
    },
  }), {virtual: true});
  jest.doMock('/lib/xp/content', () => ({
    get({key}: {key: string}) {
      expect(context.repository).toBe('com.enonic.cms.customselector');
      expect(context.branch).toBe('draft');
      expect(context.principals).toContain('role:system.admin');
      expect(key).toBe('/john-doe');
      return state.content;
    },
    create(params: Content) {
      state.itemsCreated++;
      state.content = copy(params);
      return state.content;
    },
  }), {virtual: true});
  return {
    state,
    start() {
      jest.resetModules();
      require('/main');
    },
  };
}

beforeEach(() => {
  jest.spyOn(log, 'info').mockImplementation(() => undefined);
  jest.spyOn(log, 'warning').mockImplementation(() => undefined);
});

describe('startup fixtures', () => {
  it('create the public tutorial project and draft John Doe with Norway', () => {
    const app = fixtureApp();
    app.start();
    expect(app.state.project).toEqual({
      id: 'customselector', displayName: 'Custom selector',
      publicRead: true, siteConfig: [{applicationKey}],
    });
    expect(app.state.content).toEqual({
      name: 'john-doe', parentPath: '/', displayName: 'John Doe',
      contentType: applicationKey + ':person',
      data: {firstName: 'John', lastName: 'Doe', country: 'Norway'},
    });
  });

  it('preserve content edits and project settings without duplicates on repeated startup', () => {
    const app = fixtureApp();
    app.start();
    app.state.project!.publicRead = false;
    app.state.content!.data.country = 'France';
    app.start();
    expect(app.state.project!.publicRead).toBe(false);
    expect(app.state.content!.data.country).toBe('France');
    expect(app.state.projectsCreated).toBe(1);
    expect(app.state.itemsCreated).toBe(1);
  });

  it('seed a missing item in an existing project assigned to the app', () => {
    const app = fixtureApp({id: 'customselector', publicRead: false, siteConfig: [{applicationKey}]});
    app.start();
    expect(app.state.projectsCreated).toBe(0);
    expect(app.state.project!.publicRead).toBe(false);
    expect(app.state.itemsCreated).toBe(1);
  });

  it('leave a conflicting project untouched when the app is not assigned', () => {
    const app = fixtureApp({id: 'customselector', publicRead: false});
    app.start();
    expect(app.state.projectsCreated).toBe(0);
    expect(app.state.itemsCreated).toBe(0);
    expect(app.state.project).toEqual({id: 'customselector', publicRead: false});
  });
});
