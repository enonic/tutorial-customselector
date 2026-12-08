package com.example.tutorial.customselector;

import org.osgi.service.component.annotations.Component;
import com.enonic.xp.admin.extension.AdminExtensionResponseProcessor;
import com.enonic.xp.portal.PortalRequest;
import com.enonic.xp.portal.PortalResponse;

@Component(immediate = true, property = "key=com.example.tutorial.customselector:countries")
public class FlagsCspProcessor implements AdminExtensionResponseProcessor {
    @Override
    public PortalResponse process(final PortalRequest request, final PortalResponse response) {
        request.getContentSecurityPolicy().imgSrc("https://upload.wikimedia.org");
        return response;
    }
}
