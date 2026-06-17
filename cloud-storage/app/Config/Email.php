<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

class Email extends BaseConfig
{
    public string $fromEmail = 'dourayedg@gmail.com';
    public string $fromName  = 'Drive';

    public string $protocol  = 'smtp';

    public string $SMTPHost = 'smtp.gmail.com';
    public string $SMTPUser = 'dourayedg@gmail.com';
    public string $SMTPPass = 'kcon ixzr gcpx xtsv';

    public int $SMTPPort = 587;
    public string $SMTPCrypto = 'tls';

    public string $mailType = 'html';
    public string $charset  = 'UTF-8';

    public string $CRLF = "\r\n";
    public string $newline = "\r\n";

    public bool $wordWrap = true;
    public bool $validate = false;

    public string $userAgent = 'CodeIgniter';

    public string $mailPath = '/usr/sbin/sendmail';

    public bool $SMTPKeepAlive = false;

    public int $SMTPTimeout = 5;

    public int $priority = 3;

    public bool $BCCBatchMode = false;

    public int $BCCBatchSize = 200;

    public bool $DSN = false;
}