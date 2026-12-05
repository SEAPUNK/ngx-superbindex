<?xml version="1.0" encoding="UTF-8" ?>

<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
    <xsl:output method="html" encoding="UTF-8" />

    <xsl:param name="path" />

    <xsl:param name="color-base00" />
    <xsl:param name="color-base07" />
    <xsl:param name="color-base0D" />
    <xsl:param name="color-base0E" />

    <xsl:variable name="custom-colors">
        <xsl:if test="$color-base00 != ''">
            <xsl:text>--color-base00: </xsl:text>
            <xsl:value-of select="$color-base00" />
            <xsl:text>;</xsl:text>
        </xsl:if>

        <xsl:if test="$color-base07 != ''">
            <xsl:text>--color-base07: </xsl:text>
            <xsl:value-of select="$color-base07" />
            <xsl:text>;</xsl:text>
        </xsl:if>

        <xsl:if test="$color-base0D != ''">
            <xsl:text>--color-base0D: </xsl:text>
            <xsl:value-of select="$color-base0D" />
            <xsl:text>;</xsl:text>
        </xsl:if>

        <xsl:if test="$color-base0E != ''">
            <xsl:text>--color-base0E: </xsl:text>
            <xsl:value-of select="$color-base0E" />
            <xsl:text>;</xsl:text>
        </xsl:if>
    </xsl:variable>

    <xsl:template name="format-size">
        <xsl:param name="bytes" />

        <xsl:choose>
            <xsl:when test="$bytes &gt;= 1073741824">
                <xsl:value-of select="concat(format-number($bytes div 1073741824, '0.0'), ' GiB')" />
            </xsl:when>
            <xsl:when test="$bytes &gt;= 1048576">
                <xsl:value-of select="concat(format-number($bytes div 1048576, '0.0'), ' MiB')" />
            </xsl:when>
            <xsl:when test="$bytes &gt;= 1024">
                <xsl:value-of select="concat(format-number($bytes div 1024, '0.0'), ' KiB')" />
            </xsl:when>
            <xsl:otherwise>
                <xsl:value-of select="concat($bytes, ' B')" />
            </xsl:otherwise>
        </xsl:choose>
    </xsl:template>

    <xsl:template match="/">
        <xsl:text disable-output-escaping="yes">&lt;!DOCTYPE html&gt;</xsl:text>

        <html>
            <head>
                <title>
                    <xsl:choose>
                        <xsl:when test="$path != ''">
                            <xsl:value-of select="$path" />
                        </xsl:when>
                        <xsl:otherwise>
                            <xsl:text>superbindex</xsl:text>
                        </xsl:otherwise>
                    </xsl:choose>
                </title>

                <meta name="version" content="{{version}}" />
                <meta name="viewport" content="initial-scale=1, shrink-to-fit=no, viewport-fit=cover, width=device-width, height=device-height" />

                <style><![CDATA[{{style}}]]></style>

                <xsl:if test="normalize-space($custom-colors) != ''">
                    <style>
                        <xsl:text>:root {</xsl:text>
                            <xsl:value-of select="$custom-colors" />
                        <xsl:text>}</xsl:text>
                    </style>
                </xsl:if>
            </head>
            <body>
                <div class="asset-header">
                    <button type="button" class="asset-sort asset-sort--active" data-sort-key="name" data-sort-direction="ascending">Name</button>
                    <span class="asset-size">Size</span>
                    <button type="button" class="asset-sort" data-sort-key="modified">Modified</button>
                </div>

                <ol aria-label="asset list" is="asset-list" class="asset-list">
                    <xsl:for-each select="list/*">
                        <li is="asset-item">
                            <xsl:attribute name="class">
                                <xsl:text>asset-item asset-item--</xsl:text>
                                <xsl:value-of select="name()" />
                            </xsl:attribute>

                            <xsl:attribute name="data-modified">
                                <xsl:value-of select="@mtime" />
                            </xsl:attribute>

                            <a is="asset-link">
                                <xsl:attribute name="aria-label">
                                    <xsl:value-of select="name()" />
                                    <xsl:text>&#32;</xsl:text>
                                    <xsl:value-of select="." />
                                </xsl:attribute>

                                <xsl:attribute name="data-name">
                                    <xsl:value-of select="." />
                                </xsl:attribute>

                                <xsl:attribute name="href">
                                    <xsl:value-of select="." />
                                    <xsl:if test="name() = 'directory'">
                                        <xsl:text>/</xsl:text>
                                    </xsl:if>
                                </xsl:attribute>

                                <xsl:attribute name="class">
                                    <xsl:text>asset-link asset-link--</xsl:text>
                                    <xsl:value-of select="name()" />
                                </xsl:attribute>

                                <xsl:value-of select="." />
                            </a>

                            <span class="asset-size">
                                <xsl:choose>
                                    <xsl:when test="@size">
                                        <xsl:call-template name="format-size">
                                            <xsl:with-param name="bytes" select="@size" />
                                        </xsl:call-template>
                                    </xsl:when>
                                    <xsl:otherwise>
                                        <xsl:text>-</xsl:text>
                                    </xsl:otherwise>
                                </xsl:choose>
                            </span>

                            <time class="asset-modified" datetime="{@mtime}">
                                <xsl:value-of select="translate(substring(@mtime, 1, 16), 'T', ' ')" />
                            </time>
                        </li>
                    </xsl:for-each>
                </ol>

                <script><![CDATA[{{script}}]]></script>
            </body>
        </html>
    </xsl:template>
</xsl:stylesheet>