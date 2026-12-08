import {run} from '/lib/xp/context';
import {create as createProject, get as getProject} from '/lib/xp/project';
import {create as createContent, get as getContent} from '/lib/xp/content';
import {johnDoe} from '../fixtures/john-doe';

const PROJECT_ID = 'customselector';

export function initialize(): void {
    run({principals: ['role:system.admin']}, () => {
        const project = getProject({id: PROJECT_ID}) || createProject({
            id: PROJECT_ID,
            displayName: 'Custom selector tutorial',
            publicRead: true,
            siteConfig: [{applicationKey: app.name}],
        });

        // Do not take over an existing project belonging to another application.
        if (!(project.siteConfig || []).some(config => config.applicationKey === app.name)) {
            log.warning('Skipping tutorial fixtures: project %s does not have this application assigned.', PROJECT_ID);
            return;
        }

        run({repository: 'com.enonic.cms.' + PROJECT_ID, branch: 'draft'}, () => {
            // Preserve edits and avoid duplicate content on restart or redeploy.
            if (!getContent({key: '/' + johnDoe.name})) {
                createContent({...johnDoe, contentType: app.name + ':person'});
                log.info('Created tutorial content: %s/john-doe', PROJECT_ID);
            }
        });
    });
}
