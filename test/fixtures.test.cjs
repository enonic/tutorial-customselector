const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {runInNewContext} = require('node:vm');
const {test} = require('node:test');

const applicationKey = 'com.example.tutorial.customselector';

function fixtureApp(project = null, content = null) {
    const state = {project, content, projectsCreated: 0, itemsCreated: 0};
    let context = {};
    const libraries = {
        '/lib/xp/context': {run(params, callback) {
            const previous = context;
            context = {...context, ...params};
            try { return callback(); } finally { context = previous; }
        }},
        '/lib/xp/project': {
            get() {
                assert(context.principals.includes('role:system.admin'));
                return state.project;
            },
            create(params) {
                state.projectsCreated++;
                state.project = JSON.parse(JSON.stringify(params));
                return state.project;
            },
        },
        '/lib/xp/content': {
            get({key}) {
                assert.equal(context.repository, 'com.enonic.cms.customselector');
                assert.equal(context.branch, 'draft');
                assert(context.principals.includes('role:system.admin'));
                assert.equal(key, '/john-doe');
                return state.content;
            },
            create(params) {
                state.itemsCreated++;
                state.content = JSON.parse(JSON.stringify(params));
                return state.content;
            },
        },
    };
    function load(modulePath) {
        if (libraries[modulePath]) return libraries[modulePath];
        const exports = {};
        runInNewContext(readFileSync(path.join(__dirname, '../build/typescript', modulePath + '.js'), 'utf8'), {
            exports,
            require: target => load(target.startsWith('.')
                ? path.posix.join(path.posix.dirname(modulePath), target) : target),
            app: {name: applicationKey},
            log: {info() {}, warning() {}},
        }, {filename: modulePath});
        return exports;
    }
    return {state, start() { load('/main'); }};
}

test('startup creates the public tutorial project and draft John Doe with Norway', () => {
    const app = fixtureApp();
    app.start();
    assert.deepEqual(app.state.project, {
        id: 'customselector', displayName: 'Custom selector tutorial',
        publicRead: true, siteConfig: [{applicationKey}],
    });
    assert.deepEqual(app.state.content, {
        name: 'john-doe', parentPath: '/', displayName: 'John Doe',
        contentType: applicationKey + ':person',
        data: {firstName: 'John', lastName: 'Doe', country: 'Norway'},
    });
});

test('repeated startup preserves content edits and project settings without duplicates', () => {
    const app = fixtureApp();
    app.start();
    app.state.project.publicRead = false;
    app.state.content.data.country = 'France';
    app.start();
    assert.equal(app.state.project.publicRead, false);
    assert.equal(app.state.content.data.country, 'France');
    assert.equal(app.state.projectsCreated, 1);
    assert.equal(app.state.itemsCreated, 1);
});

test('startup can seed a missing item in an existing project assigned to the app', () => {
    const app = fixtureApp({id: 'customselector', publicRead: false, siteConfig: [{applicationKey}]});
    app.start();
    assert.equal(app.state.projectsCreated, 0);
    assert.equal(app.state.project.publicRead, false);
    assert.equal(app.state.itemsCreated, 1);
});

test('startup leaves a conflicting project untouched when the app is not assigned', () => {
    const app = fixtureApp({id: 'customselector', publicRead: false});
    app.start();
    assert.equal(app.state.projectsCreated, 0);
    assert.equal(app.state.itemsCreated, 0);
    assert.deepEqual(app.state.project, {id: 'customselector', publicRead: false});
});
